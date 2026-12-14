export interface OriginAllowlist {
  exact: string[];
  patterns: RegExp[];
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function parseAllowedOrigins(
  corsAllowedOrigins?: string,
  frontendUrl?: string,
): string[] {
  const configured = new Set<string>();

  if (corsAllowedOrigins) {
    for (const origin of corsAllowedOrigins.split(',')) {
      const trimmed = origin.trim();
      if (trimmed) configured.add(trimmed);
    }
  }

  if (frontendUrl) {
    const trimmed = frontendUrl.trim();
    if (trimmed) configured.add(trimmed);
  }

  return configured.size > 0
    ? Array.from(configured)
    : ['http://localhost:3001', 'http://127.0.0.1:3001'];
}

export function compileOriginAllowlist(origins: string[]): OriginAllowlist {
  const exact: string[] = [];
  const patterns: RegExp[] = [];

  for (const entry of origins) {
    if (entry.includes('*')) {
      const escaped = entry
        .replace(/[.+*?^${}()|[\]\\]/g, '\\$&')
        .replace(/\\\*/g, '[a-z0-9-]+');
      patterns.push(new RegExp(`^${escaped}$`, 'i'));
    } else {
      exact.push(entry);
    }
  }

  return { exact, patterns };
}

export function isOriginAllowed(
  origin: string,
  allowlist: OriginAllowlist,
): boolean {
  if (allowlist.exact.includes(origin)) return true;
  return allowlist.patterns.some((pattern) => pattern.test(origin));
}

export function extractRequestOrigin(
  originHeader?: string,
  refererHeader?: string,
): string | null {
  if (originHeader && originHeader.trim() && originHeader.trim() !== 'null') {
    return originHeader.trim();
  }
  if (refererHeader && refererHeader.trim()) {
    try {
      return new URL(refererHeader.trim()).origin;
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Validates state-changing cookie-authenticated browser requests against the
 * configured origin allowlist to defend against cross-site request forgery.
 */
export function isCsrfOriginValid(
  method: string,
  cookieHeader: string | undefined,
  originHeader: string | undefined,
  refererHeader: string | undefined,
  allowlist: OriginAllowlist,
): boolean {
  if (!MUTATING_METHODS.has(method.toUpperCase())) {
    return true;
  }

  // Non-cookie requests (e.g. M-Pesa callbacks, server-to-server) are not browser cookie CSRF targets
  if (!cookieHeader || !cookieHeader.trim()) {
    return true;
  }

  // Explicit "Origin: null" (e.g. sandboxed iframe / data URL) is always rejected on cookie mutations
  if (originHeader?.trim() === 'null') {
    return false;
  }

  const requestOrigin = extractRequestOrigin(originHeader, refererHeader);
  if (!requestOrigin) {
    // Do not treat missing Origin and Referer as safe for browser cookie-authenticated mutations
    return false;
  }

  return isOriginAllowed(requestOrigin, allowlist);
}
