import { describe, expect, it } from 'vitest';
import {
  compileOriginAllowlist,
  isCsrfOriginValid,
  isOriginAllowed,
  parseAllowedOrigins,
} from './origin-policy.js';

describe('Origin & CSRF Policy', () => {
  const allowlist = compileOriginAllowlist(
    parseAllowedOrigins(
      'https://app.example.test,https://example.test,https://*.example.test',
    ),
  );

  it('allows exact and single-level wildcard subdomain origins', () => {
    expect(isOriginAllowed('https://app.example.test', allowlist)).toBe(true);
    expect(isOriginAllowed('https://example.test', allowlist)).toBe(true);
    expect(isOriginAllowed('https://akonyalib.example.test', allowlist)).toBe(true);
  });

  it('rejects multi-level subdomains, scheme mismatches, and lookalike domains', () => {
    expect(isOriginAllowed('https://a.b.example.test', allowlist)).toBe(false);
    expect(isOriginAllowed('http://akonyalib.example.test', allowlist)).toBe(false);
    expect(isOriginAllowed('https://evilexample.test', allowlist)).toBe(false);
    expect(isOriginAllowed('https://app.example.test.evil.com', allowlist)).toBe(false);
  });

  it('blocks cookie-authenticated mutating requests from disallowed or null origins', () => {
    expect(
      isCsrfOriginValid(
        'POST',
        'access_token=abc',
        'https://evil.test',
        undefined,
        allowlist,
      ),
    ).toBe(false);

    expect(
      isCsrfOriginValid(
        'DELETE',
        'access_token=abc',
        'null',
        undefined,
        allowlist,
      ),
    ).toBe(false);

    expect(
      isCsrfOriginValid(
        'PATCH',
        'access_token=abc',
        undefined,
        'https://evil.test/form',
        allowlist,
      ),
    ).toBe(false);

    expect(
      isCsrfOriginValid(
        'POST',
        'access_token=abc',
        undefined,
        undefined,
        allowlist,
      ),
    ).toBe(false);
  });

  it('allows cookie-authenticated mutating requests from allowed origins and non-cookie webhooks', () => {
    expect(
      isCsrfOriginValid(
        'POST',
        'access_token=abc',
        'https://akonyalib.example.test',
        undefined,
        allowlist,
      ),
    ).toBe(true);

    expect(
      isCsrfOriginValid(
        'POST',
        undefined,
        'https://safaricom.co.ke',
        undefined,
        allowlist,
      ),
    ).toBe(true);

    expect(
      isCsrfOriginValid(
        'GET',
        'access_token=abc',
        'https://evil.test',
        undefined,
        allowlist,
      ),
    ).toBe(true);
  });
});
