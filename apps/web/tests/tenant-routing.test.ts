import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildSanitizedTenantHeaders,
  resolveTenantRequest,
  resolveTenantSlugFromHost,
} from "../lib/tenant-routing.ts";

describe("Tenant Subdomain Routing", () => {
  it("treats central, public, API, and reserved hostnames as non-tenant", () => {
    assert.equal(resolveTenantSlugFromHost("app.complace.co.ke"), null);
    assert.equal(resolveTenantSlugFromHost("complace.co.ke"), null);
    assert.equal(resolveTenantSlugFromHost("www.complace.co.ke"), null);
    assert.equal(resolveTenantSlugFromHost("api.complace.co.ke"), null);
    assert.equal(resolveTenantSlugFromHost("localhost:3001"), null);
    assert.equal(resolveTenantSlugFromHost("lms-virid-nu.vercel.app"), null);
  });

  it("rejects multi-level and malformed subdomains", () => {
    assert.equal(resolveTenantSlugFromHost("a.b.complace.co.ke"), null);
    assert.equal(resolveTenantSlugFromHost("-bad.complace.co.ke"), null);
    assert.equal(resolveTenantSlugFromHost(".complace.co.ke"), null);
  });

  it("resolves valid tenant hostnames case-insensitively and strips ports", () => {
    assert.equal(
      resolveTenantSlugFromHost("Akonyalib.ComPlace.co.ke:443"),
      "akonyalib",
    );
    assert.equal(
      resolveTenantSlugFromHost("greenfield-school.complace.co.ke"),
      "greenfield-school",
    );
  });

  it("rewrites tenant homepage and nested tenant routes without double-prefixing", () => {
    assert.deepEqual(resolveTenantRequest("akonyalib.complace.co.ke", "/"), {
      tenantSlug: "akonyalib",
      rewritePath: "/libraries/akonyalib",
    });

    assert.deepEqual(
      resolveTenantRequest("akonyalib.complace.co.ke", "/login"),
      {
        tenantSlug: "akonyalib",
        rewritePath: "/libraries/akonyalib/login",
      },
    );

    assert.deepEqual(
      resolveTenantRequest("akonyalib.complace.co.ke", "/catalogue/book-123"),
      {
        tenantSlug: "akonyalib",
        rewritePath: "/libraries/akonyalib/catalogue/book-123",
      },
    );

    assert.deepEqual(
      resolveTenantRequest("akonyalib.complace.co.ke", "/request-membership"),
      {
        tenantSlug: "akonyalib",
        rewritePath: "/libraries/akonyalib/request-membership",
      },
    );

    assert.deepEqual(
      resolveTenantRequest("akonyalib.complace.co.ke", "/workspace/loans"),
      {
        tenantSlug: "akonyalib",
        rewritePath: "/libraries/akonyalib/workspace/loans",
      },
    );

    // Already prefixed path must not double-prefix
    assert.deepEqual(
      resolveTenantRequest(
        "akonyalib.complace.co.ke",
        "/libraries/akonyalib/login",
      ),
      {
        tenantSlug: "akonyalib",
        rewritePath: null,
      },
    );
  });

  it("never rewrites API paths or static assets", () => {
    assert.deepEqual(
      resolveTenantRequest("akonyalib.complace.co.ke", "/api/v1/auth/login"),
      { tenantSlug: null, rewritePath: null },
    );
    assert.deepEqual(
      resolveTenantRequest(
        "akonyalib.complace.co.ke",
        "/_next/static/chunks/main.js",
      ),
      { tenantSlug: null, rewritePath: null },
    );
    assert.deepEqual(
      resolveTenantRequest(
        "akonyalib.complace.co.ke",
        "/brand/comonplace-mark.png",
      ),
      { tenantSlug: null, rewritePath: null },
    );
    assert.deepEqual(
      resolveTenantRequest("akonyalib.complace.co.ke", "/favicon.ico"),
      { tenantSlug: null, rewritePath: null },
    );
  });

  it("strips spoofed x-tenant-slug headers from incoming requests", () => {
    const incoming = new Headers({
      host: "app.complace.co.ke",
      "x-tenant-slug": "spoofed-library",
    });
    const centralHeaders = buildSanitizedTenantHeaders(incoming, null);
    assert.equal(centralHeaders.get("x-tenant-slug"), null);

    const tenantHeaders = buildSanitizedTenantHeaders(incoming, "akonyalib");
    assert.equal(tenantHeaders.get("x-tenant-slug"), "akonyalib");
  });
});
