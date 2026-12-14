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
}

/**
 * Extracts a valid single-level tenant subdomain from a Host header.
 * Returns null for the root domain, reserved subdomains (app, www, api),
 * multi-level subdomains, localhost, or preview domains.
 */
export function resolveTenantSlugFromHost(
  rawHost: string | null | undefined,
  rootDomain = "complace.co.ke",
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
  rootDomain = "complace.co.ke",
): TenantRouteResolution {
  if (
    pathname === "/favicon.ico" ||
    EXCLUDED_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    return { tenantSlug: null, rewritePath: null };
  }

  const tenantSlug = resolveTenantSlugFromHost(rawHost, rootDomain);
  if (!tenantSlug) {
    return { tenantSlug: null, rewritePath: null };
  }

  const tenantBase = `/libraries/${tenantSlug}`;

  // Avoid double-prefixing if already targeting `/libraries/{slug}...`
  if (pathname === tenantBase || pathname.startsWith(`${tenantBase}/`)) {
    return { tenantSlug, rewritePath: null };
  }

  if (pathname === "/") {
    return { tenantSlug, rewritePath: tenantBase };
  }

  if (
    TENANT_REWRITE_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  ) {
    return { tenantSlug, rewritePath: `${tenantBase}${pathname}` };
  }

  return { tenantSlug, rewritePath: null };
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
