import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  buildSanitizedTenantHeaders,
  resolveTenantRequest,
  resolveTenantSlugFromHost,
} from "./lib/tenant-routing";

type TenantResolution =
  | { status: "active"; tenantSlug: string }
  | { status: "not_found" }
  | { status: "unavailable" };

const RESERVED_SUBDOMAINS = new Set(["app", "www", "api"]);

function isTenantHostnameCandidate(
  rawHost: string | null,
  rootDomain: string,
): boolean {
  if (!rawHost || !rootDomain) return false;
  const hostname = rawHost.split(":")[0]?.trim().toLowerCase() ?? "";
  const suffix = `.${rootDomain.trim().toLowerCase()}`;
  if (!hostname.endsWith(suffix)) return false;
  const label = hostname.slice(0, -suffix.length);
  return Boolean(label) && !RESERVED_SUBDOMAINS.has(label);
}

async function resolveTenantByHostname(
  hostname: string,
): Promise<TenantResolution> {
  const apiUrl = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "")
    .trim()
    .replace(/\/+$/, "");

  // Fail closed: never serve a tenant workspace if authoritative API URL is missing.
  if (!apiUrl) return { status: "unavailable" };

  try {
    const url = new URL(`${apiUrl}/api/v1/public/tenant/resolve`);
    url.searchParams.set("hostname", hostname);

    const res = await fetch(url, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });

    if (res.status === 404 || res.status === 400) {
      return { status: "not_found" };
    }
    if (!res.ok) return { status: "unavailable" };

    const tenant: unknown = await res.json();
    if (
      typeof tenant !== "object" ||
      tenant === null ||
      !("slug" in tenant) ||
      typeof tenant.slug !== "string" ||
      !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(tenant.slug)
    ) {
      return { status: "unavailable" };
    }

    return { status: "active", tenantSlug: tenant.slug };
  } catch {
    return { status: "unavailable" };
  }
}

function unavailableResponse() {
  return new NextResponse(
    "Library workspace temporarily unavailable. Please try again shortly.",
    {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Retry-After": "10",
      },
    },
  );
}

function notFoundResponse(request: NextRequest) {
  const notFoundUrl = request.nextUrl.clone();
  notFoundUrl.pathname = "/library-not-found";
  return NextResponse.rewrite(notFoundUrl, { status: 404 });
}

export async function proxy(request: NextRequest) {
  const rootDomain = (
    process.env.ROOT_DOMAIN ||
    process.env.NEXT_PUBLIC_ROOT_DOMAIN ||
    ""
  )
    .trim()
    .toLowerCase()
    .replace(/^\.+|\.+$/g, "");

  if (!rootDomain && process.env.NODE_ENV === "production") {
    return unavailableResponse();
  }

  const rawHost = request.headers.get("host");
  const isTenantHost = isTenantHostnameCandidate(rawHost, rootDomain);
  const hostSlug = resolveTenantSlugFromHost(rawHost, rootDomain);

  // A hostname below the tenant root must be a valid single-level label.
  if (isTenantHost && !hostSlug) {
    return notFoundResponse(request);
  }

  let canonicalTenantSlug: string | null = null;
  if (hostSlug) {
    const result = await resolveTenantByHostname(`${hostSlug}.${rootDomain}`);
    if (result.status === "not_found") return notFoundResponse(request);
    if (result.status === "unavailable") return unavailableResponse();
    canonicalTenantSlug = result.tenantSlug;
  }

  const { tenantSlug, rewritePath, mismatch } = resolveTenantRequest(
    rawHost,
    request.nextUrl.pathname,
    rootDomain,
    canonicalTenantSlug,
  );

  const requestHeaders = buildSanitizedTenantHeaders(
    request.headers,
    tenantSlug,
  );

  if (mismatch && rewritePath) {
    const notFoundUrl = request.nextUrl.clone();
    notFoundUrl.pathname = rewritePath;
    return NextResponse.rewrite(notFoundUrl, {
      status: 404,
      request: { headers: requestHeaders },
    });
  }

  if (rewritePath) {
    const url = request.nextUrl.clone();
    url.pathname = rewritePath;
    const response = NextResponse.rewrite(url, {
      request: { headers: requestHeaders },
    });
    if (tenantSlug) response.headers.set("x-tenant-slug", tenantSlug);
    return response;
  }

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  if (tenantSlug) response.headers.set("x-tenant-slug", tenantSlug);
  return response;
}

export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|brand/|images/|favicon.ico|library-not-found).*)",
  ],
};
