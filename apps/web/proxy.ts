import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  buildSanitizedTenantHeaders,
  resolveTenantRequest,
} from "./lib/tenant-routing";

type TenantVerificationResult = "active" | "not_found" | "unavailable";

async function verifyTenantActive(
  tenantSlug: string,
): Promise<TenantVerificationResult> {
  const apiUrl = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "")
    .trim()
    .replace(/\/+$/, "");

  // Fail closed: never serve a tenant workspace if authoritative API URL is missing
  if (!apiUrl) {
    return "unavailable";
  }

  try {
    const res = await fetch(
      `${apiUrl}/api/public/libraries/${encodeURIComponent(tenantSlug)}`,
      {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      },
    );
    if (res.ok) return "active";
    if (res.status === 404 || res.status === 400) return "not_found";
    return "unavailable";
  } catch {
    // Fail closed on timeout or network outage
    return "unavailable";
  }
}

export async function proxy(request: NextRequest) {
  const rootDomain =
    process.env.ROOT_DOMAIN || process.env.NEXT_PUBLIC_ROOT_DOMAIN || "";
  const { tenantSlug, rewritePath, mismatch } = resolveTenantRequest(
    request.headers.get("host"),
    request.nextUrl.pathname,
    rootDomain,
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

  if (tenantSlug) {
    const status = await verifyTenantActive(tenantSlug);
    if (status === "not_found") {
      const notFoundUrl = request.nextUrl.clone();
      notFoundUrl.pathname = "/library-not-found";
      return NextResponse.rewrite(notFoundUrl, {
        status: 404,
        request: { headers: requestHeaders },
      });
    }
    if (status === "unavailable") {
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
  }

  if (rewritePath) {
    const url = request.nextUrl.clone();
    url.pathname = rewritePath;
    const response = NextResponse.rewrite(url, {
      request: { headers: requestHeaders },
    });
    if (tenantSlug) {
      response.headers.set("x-tenant-slug", tenantSlug);
    }
    return response;
  }

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  if (tenantSlug) {
    response.headers.set("x-tenant-slug", tenantSlug);
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|brand/|images/|favicon.ico|library-not-found).*)",
  ],
};
