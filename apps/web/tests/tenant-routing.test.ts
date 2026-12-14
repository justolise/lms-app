import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildSanitizedTenantHeaders,
  resolveTenantRequest,
  resolveTenantSlugFromHost,
} from "../lib/tenant-routing.ts";

const TEST_ROOT_DOMAIN = "example.test";

describe("Tenant Subdomain Routing", () => {
  it("returns null when rootDomain is not configured", () => {
    assert.equal(resolveTenantSlugFromHost("akonyalib.example.test", ""), null);
  });

  it("treats central, public, API, and reserved hostnames as non-tenant", () => {
    assert.equal(
      resolveTenantSlugFromHost("app.example.test", TEST_ROOT_DOMAIN),
      null,
    );
    assert.equal(
      resolveTenantSlugFromHost("example.test", TEST_ROOT_DOMAIN),
      null,
    );
    assert.equal(
      resolveTenantSlugFromHost("www.example.test", TEST_ROOT_DOMAIN),
      null,
    );
    assert.equal(
      resolveTenantSlugFromHost("api.example.test", TEST_ROOT_DOMAIN),
      null,
    );
    assert.equal(
      resolveTenantSlugFromHost("localhost:3001", TEST_ROOT_DOMAIN),
      null,
    );
    assert.equal(
      resolveTenantSlugFromHost("lms-virid-nu.vercel.app", TEST_ROOT_DOMAIN),
      null,
    );
  });

  it("rejects multi-level and malformed subdomains", () => {
    assert.equal(
      resolveTenantSlugFromHost("a.b.example.test", TEST_ROOT_DOMAIN),
      null,
    );
    assert.equal(
      resolveTenantSlugFromHost("-bad.example.test", TEST_ROOT_DOMAIN),
      null,
    );
    assert.equal(
      resolveTenantSlugFromHost(".example.test", TEST_ROOT_DOMAIN),
      null,
    );
  });

  it("resolves valid tenant hostnames case-insensitively and strips ports", () => {
    assert.equal(
      resolveTenantSlugFromHost("Akonyalib.Example.Test:443", TEST_ROOT_DOMAIN),
      "akonyalib",
    );
    assert.equal(
      resolveTenantSlugFromHost(
        "greenfield-school.example.test",
        TEST_ROOT_DOMAIN,
      ),
      "greenfield-school",
    );
  });

  it("rewrites tenant homepage and nested tenant routes without double-prefixing", () => {
    assert.deepEqual(
      resolveTenantRequest("akonyalib.example.test", "/", TEST_ROOT_DOMAIN),
      {
        tenantSlug: "akonyalib",
        rewritePath: "/libraries/akonyalib",
        mismatch: false,
      },
    );

    assert.deepEqual(
      resolveTenantRequest(
        "akonyalib.example.test",
        "/login",
        TEST_ROOT_DOMAIN,
      ),
      {
        tenantSlug: "akonyalib",
        rewritePath: "/libraries/akonyalib/login",
        mismatch: false,
      },
    );

    assert.deepEqual(
      resolveTenantRequest(
        "akonyalib.example.test",
        "/catalogue/book-123",
        TEST_ROOT_DOMAIN,
      ),
      {
        tenantSlug: "akonyalib",
        rewritePath: "/libraries/akonyalib/catalogue/book-123",
        mismatch: false,
      },
    );

    assert.deepEqual(
      resolveTenantRequest(
        "akonyalib.example.test",
        "/request-membership",
        TEST_ROOT_DOMAIN,
      ),
      {
        tenantSlug: "akonyalib",
        rewritePath: "/libraries/akonyalib/request-membership",
        mismatch: false,
      },
    );

    assert.deepEqual(
      resolveTenantRequest(
        "akonyalib.example.test",
        "/workspace/loans",
        TEST_ROOT_DOMAIN,
      ),
      {
        tenantSlug: "akonyalib",
        rewritePath: "/libraries/akonyalib/workspace/loans",
        mismatch: false,
      },
    );

    // Already prefixed path must not double-prefix
    assert.deepEqual(
      resolveTenantRequest(
        "akonyalib.example.test",
        "/libraries/akonyalib/login",
        TEST_ROOT_DOMAIN,
      ),
      {
        tenantSlug: "akonyalib",
        rewritePath: null,
        mismatch: false,
      },
    );
  });

  it("rejects mismatched /libraries/{otherSlug} paths on a tenant hostname", () => {
    assert.deepEqual(
      resolveTenantRequest(
        "greenpark.example.test",
        "/libraries/akonya-library/workspace/dashboard",
        TEST_ROOT_DOMAIN,
      ),
      {
        tenantSlug: "greenpark",
        rewritePath: "/library-not-found",
        mismatch: true,
      },
    );

    assert.deepEqual(
      resolveTenantRequest(
        "akonya-library.example.test",
        "/libraries/greenpark/login",
        TEST_ROOT_DOMAIN,
      ),
      {
        tenantSlug: "akonya-library",
        rewritePath: "/library-not-found",
        mismatch: true,
      },
    );
  });

  it("never rewrites API paths or static assets", () => {
    assert.deepEqual(
      resolveTenantRequest(
        "akonyalib.example.test",
        "/api/v1/auth/login",
        TEST_ROOT_DOMAIN,
      ),
      { tenantSlug: null, rewritePath: null, mismatch: false },
    );
    assert.deepEqual(
      resolveTenantRequest(
        "akonyalib.example.test",
        "/_next/static/chunks/main.js",
        TEST_ROOT_DOMAIN,
      ),
      { tenantSlug: null, rewritePath: null, mismatch: false },
    );
    assert.deepEqual(
      resolveTenantRequest(
        "akonyalib.example.test",
        "/brand/comonplace-mark.png",
        TEST_ROOT_DOMAIN,
      ),
      { tenantSlug: null, rewritePath: null, mismatch: false },
    );
    assert.deepEqual(
      resolveTenantRequest(
        "akonyalib.example.test",
        "/favicon.ico",
        TEST_ROOT_DOMAIN,
      ),
      { tenantSlug: null, rewritePath: null, mismatch: false },
    );
  });

  it("strips spoofed x-tenant-slug headers from incoming requests", () => {
    const incoming = new Headers({
      host: "app.example.test",
      "x-tenant-slug": "spoofed-library",
    });
    const centralHeaders = buildSanitizedTenantHeaders(incoming, null);
    assert.equal(centralHeaders.get("x-tenant-slug"), null);

    const tenantHeaders = buildSanitizedTenantHeaders(incoming, "akonyalib");
    assert.equal(tenantHeaders.get("x-tenant-slug"), "akonyalib");
  });
});
