import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  buildSanitizedTenantHeaders,
  resolveTenantRequest,
} from "./lib/tenant-routing";

async function isTenantActive(tenantSlug: string): Promise<boolean> {
  const apiUrl = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "")
    .trim()
    .replace(/\/+$/, "");

  // If API URL is not configured (e.g. local unit/build checks), skip remote lookup
  if (!apiUrl) {
    return true;
  }

  try {
    const res = await fetch(
      `${apiUrl}/api/public/libraries/${encodeURIComponent(tenantSlug)}`,
      {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      },
    );
    return res.ok;
  } catch {
    // On transient network error/cold start, let the page handle graceful error state
    return true;
  }
}

export async function proxy(request: NextRequest) {
  const rootDomain =
    process.env.ROOT_DOMAIN || process.env.NEXT_PUBLIC_ROOT_DOMAIN || "";
  const { tenantSlug, rewritePath } = resolveTenantRequest(
    request.headers.get("host"),
    request.nextUrl.pathname,
    rootDomain,
  );

  const requestHeaders = buildSanitizedTenantHeaders(
    request.headers,
    tenantSlug,
  );

  if (tenantSlug) {
    const exists = await isTenantActive(tenantSlug);
    if (!exists) {
      const notFoundUrl = request.nextUrl.clone();
      notFoundUrl.pathname = "/library-not-found";
      return NextResponse.rewrite(notFoundUrl, {
        status: 404,
        request: { headers: requestHeaders },
      });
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
