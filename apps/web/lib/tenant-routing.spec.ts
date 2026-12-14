import { describe, expect, it } from "vitest";
import {
  buildSanitizedTenantHeaders,
  resolveTenantRequest,
} from "./tenant-routing";

describe("tenant hostname alias routing", () => {
  const aliasHost = "akonya.complace.co.ke";
  const canonicalSlug = "akonya-library";
  const rootDomain = "complace.co.ke";

  it("rewrites an alias hostname to the canonical tenant route", () => {
    expect(
      resolveTenantRequest(aliasHost, "/login", rootDomain, canonicalSlug),
    ).toEqual({
      tenantSlug: canonicalSlug,
      rewritePath: "/libraries/akonya-library/login",
      mismatch: false,
    });
  });

  it("accepts the canonical tenant path on its alias hostname", () => {
    expect(
      resolveTenantRequest(
        aliasHost,
        "/libraries/akonya-library/workspace/dashboard",
        rootDomain,
        canonicalSlug,
      ),
    ).toEqual({
      tenantSlug: canonicalSlug,
      rewritePath: null,
      mismatch: false,
    });
  });

  it("rejects a path for another tenant on the alias hostname", () => {
    expect(
      resolveTenantRequest(
        aliasHost,
        "/libraries/greenpark/workspace/dashboard",
        rootDomain,
        canonicalSlug,
      ),
    ).toEqual({
      tenantSlug: canonicalSlug,
      rewritePath: "/library-not-found",
      mismatch: true,
    });
  });

  it("replaces any client-supplied tenant header with the resolved canonical slug", () => {
    const incoming = new Headers({ "x-tenant-slug": "greenpark" });
    const headers = buildSanitizedTenantHeaders(incoming, canonicalSlug);

    expect(headers.get("x-tenant-slug")).toBe(canonicalSlug);
  });
});
