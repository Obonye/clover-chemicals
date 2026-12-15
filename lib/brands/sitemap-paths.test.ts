import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { brandSitemapPaths } from "./sitemap-paths.ts";

describe("brandSitemapPaths", () => {
  it("lists only brands with an intro or description", () => {
    const paths = brandSitemapPaths([
      { slug: "diversey", name: "Diversey", about: "Cleaning ranges.", _updatedAt: "2026-12-01T10:00:00Z" },
      { slug: "hach", name: "Hach", description: "Water testing." },
      { slug: "merck", name: "Merck" },
    ]);

    assert.deepEqual(
      paths.map((entry) => entry.path),
      ["/brands", "/brands/diversey", "/brands/hach"],
    );
    assert.equal(paths[1].lastModified, "2026-12-01T10:00:00Z");
  });

  it("leaves out a brand that is switched off in Studio", () => {
    const paths = brandSitemapPaths([{ slug: "diversey", name: "Diversey", about: "Text.", seo: { noIndex: true } }]);

    assert.deepEqual(paths, []);
  });

  it("lists nothing, not even /brands, when no brand is ready", () => {
    assert.deepEqual(brandSitemapPaths([{ slug: "merck", name: "Merck" }, { slug: null, name: "X", about: "t" }]), []);
  });
});
