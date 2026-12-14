import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildLibraryPortalHref,
  normalizePublicLibraries,
} from "../src/lib/libraries-directory.ts";

describe("Public Libraries Directory", () => {
  it("normalizes array, { libraries }, and { items } API payloads", () => {
    const sample = [
      { id: "1", name: "Akonya Library", slug: "akonyalib", status: "ACTIVE" },
    ];
    assert.equal(normalizePublicLibraries(sample).length, 1);
    assert.equal(normalizePublicLibraries({ libraries: sample }).length, 1);
    assert.equal(normalizePublicLibraries({ items: sample }).length, 1);
  });

  it("filters out inactive, suspended, or malformed library entries", () => {
    const payload = {
      libraries: [
        { id: "1", name: "Active Lib", slug: "active-lib", status: "ACTIVE" },
        { id: "2", name: "Suspended Lib", slug: "susp", status: "SUSPENDED" },
        { id: "3", name: "", slug: "no-name", status: "ACTIVE" },
        { id: "4", name: "No Slug", slug: "" },
        null,
      ],
    };

    const result = normalizePublicLibraries(payload);
    assert.equal(result.length, 1);
    assert.equal(result[0]?.slug, "active-lib");
  });

  it("handles empty or unavailable API payloads gracefully", () => {
    assert.deepEqual(normalizePublicLibraries(null), []);
    assert.deepEqual(normalizePublicLibraries(undefined), []);
    assert.deepEqual(normalizePublicLibraries({}), []);
  });

  it("builds safe tenant portal links from configured appUrl", () => {
    assert.equal(
      buildLibraryPortalHref("https://app.example.test/", "akonyalib"),
      "https://app.example.test/libraries/akonyalib",
    );
    assert.equal(
      buildLibraryPortalHref("", "akonyalib"),
      "/libraries/akonyalib",
    );
  });
});
