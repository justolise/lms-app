import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  buildSanitizedTenantHeaders,
  resolveTenantRequest,
} from "./lib/tenant-routing";

export function proxy(request: NextRequest) {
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
    "/((?!api/|_next/static|_next/image|brand/|images/|favicon.ico).*)",
  ],
};
