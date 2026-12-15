import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { solutionSitemapPaths } from "./sitemap-paths.ts";

describe("solutionSitemapPaths", () => {
  it("lists only approved pages, under their division", () => {
    const paths = solutionSitemapPaths([
      { slug: "hospital-hygiene", division: "chemicals", reviewStatus: "approved", _updatedAt: "2026-12-01T00:00:00Z" },
      { slug: "mining", division: "chemicals", reviewStatus: "needsReview" },
      { slug: "theatre", division: "medical", reviewStatus: "approved" },
      { slug: "old", division: "chemicals", reviewStatus: "draft" },
    ]);

    assert.deepEqual(
      paths.map((entry) => entry.path),
      ["/chemical/solutions/hospital-hygiene", "/medical/solutions/theatre"],
    );
    assert.equal(paths[0].lastModified, "2026-12-01T00:00:00Z");
  });

  it("leaves out an approved page that is hidden from search", () => {
    assert.deepEqual(
      solutionSitemapPaths([{ slug: "x", division: "chemicals", reviewStatus: "approved", seo: { noIndex: true } }]),
      [],
    );
  });
});
