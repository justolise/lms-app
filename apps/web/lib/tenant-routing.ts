const RESERVED_SUBDOMAINS = new Set(["app", "www", "api"]);

const TENANT_REWRITE_PREFIXES = [
  "/login",
  "/catalogue",
  "/request-membership",
  "/workspace",
] as const;

const EXCLUDED_PATH_PREFIXES = [
  "/api/",
  "/_next/",
  "/brand/",
  "/images/",
] as const;

export interface TenantRouteResolution {
  tenantSlug: string | null;
  rewritePath: string | null;
  mismatch: boolean;
}

/**
 * Extracts a valid single-level tenant subdomain from a Host header.
 * Returns null for the root domain, reserved subdomains (app, www, api),
 * multi-level subdomains, localhost, or preview domains.
 */
export function resolveTenantSlugFromHost(
  rawHost: string | null | undefined,
  rootDomain = "",
): string | null {
  if (!rawHost) return null;

  const hostname = rawHost.split(":")[0]?.trim().toLowerCase() ?? "";
  const normalizedRoot = rootDomain.trim().toLowerCase();

  if (!hostname || !normalizedRoot) return null;
  if (!hostname.endsWith(`.${normalizedRoot}`)) return null;

  const subdomain = hostname.slice(0, -(normalizedRoot.length + 1));
  if (!subdomain || subdomain.includes(".")) return null;
  if (RESERVED_SUBDOMAINS.has(subdomain)) return null;
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain)) {
    return null;
  }

  return subdomain;
}

/**
 * Resolves whether an incoming request on a tenant subdomain should be
 * rewritten to `/libraries/{slug}...` while preserving non-tenant routes,
 * static assets, API paths, and already-prefixed library paths.
 */
export function resolveTenantRequest(
  rawHost: string | null | undefined,
  pathname: string,
  rootDomain = "",
  canonicalTenantSlug?: string | null,
): TenantRouteResolution {
  if (
    pathname === "/favicon.ico" ||
    pathname === "/library-not-found" ||
    EXCLUDED_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    return { tenantSlug: null, rewritePath: null, mismatch: false };
  }

  const hostSlug = resolveTenantSlugFromHost(rawHost, rootDomain);
  const tenantSlug = canonicalTenantSlug ?? hostSlug;
  if (
    !tenantSlug ||
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(tenantSlug)
  ) {
    return { tenantSlug: null, rewritePath: null, mismatch: false };
  }

  const tenantBase = `/libraries/${tenantSlug}`;

  // Hostname-to-path consistency: reject `/libraries/{otherSlug}...` on `{tenantSlug}.rootDomain`
  if (pathname === "/libraries" || pathname.startsWith("/libraries/")) {
    const pathSlug = pathname.split("/")[2]?.trim().toLowerCase();
    if (!pathSlug || pathSlug !== tenantSlug) {
      return {
        tenantSlug,
        rewritePath: "/library-not-found",
        mismatch: true,
      };
    }
    return { tenantSlug, rewritePath: null, mismatch: false };
  }

  if (pathname === "/") {
    return { tenantSlug, rewritePath: tenantBase, mismatch: false };
  }

  if (
    TENANT_REWRITE_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  ) {
    return {
      tenantSlug,
      rewritePath: `${tenantBase}${pathname}`,
      mismatch: false,
    };
  }

  return { tenantSlug, rewritePath: null, mismatch: false };
}

/**
 * Strips any client-supplied `x-tenant-slug` header and attaches the
 * verified host-derived slug (if present).
 */
export function buildSanitizedTenantHeaders(
  incomingHeaders: Headers,
  tenantSlug: string | null,
): Headers {
  const sanitized = new Headers(incomingHeaders);
  sanitized.delete("x-tenant-slug");
  if (tenantSlug) {
    sanitized.set("x-tenant-slug", tenantSlug);
  }
  return sanitized;
}
