import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const RESERVED_SUBDOMAINS = new Set(["app", "www", "api"]);

export function middleware(request: NextRequest) {
  const rawHost = request.headers.get("host") ?? "";
  const hostname = rawHost.split(":")[0]?.toLowerCase() ?? "";
  const rootDomain = (
    process.env.NEXT_PUBLIC_ROOT_DOMAIN || "complace.co.ke"
  ).toLowerCase();

  if (hostname.endsWith(`.${rootDomain}`)) {
    const subdomain = hostname.slice(0, -(rootDomain.length + 1));
    if (
      subdomain &&
      !subdomain.includes(".") &&
      !RESERVED_SUBDOMAINS.has(subdomain)
    ) {
      const url = request.nextUrl.clone();
      if (url.pathname === "/") {
        url.pathname = `/libraries/${subdomain}`;
        const response = NextResponse.rewrite(url);
        response.headers.set("x-tenant-slug", subdomain);
        return response;
      }

      const response = NextResponse.next();
      response.headers.set("x-tenant-slug", subdomain);
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|brand/|images/|favicon.ico).*)",
  ],
};
