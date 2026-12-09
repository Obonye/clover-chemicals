import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { describe, it } from "node:test";

import { divisions } from "./divisions.ts";

// app/[division] is a top-level dynamic route, so a division slug equal to
// another top-level route (about, news, rfq…) would collide with it.
const reserved = readdirSync(new URL("../app", import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !/^[[(@_.]/.test(entry.name))
  .map((entry) => entry.name);

describe("divisions config", () => {
  it("has no slug that clashes with a top-level route", () => {
    for (const division of divisions) {
      assert.ok(!reserved.includes(division.slug), `"${division.slug}" clashes with /${division.slug}`);
    }
  });

  it("has unique slugs", () => {
    const slugs = divisions.map((division) => division.slug);

    assert.equal(new Set(slugs).size, slugs.length);
  });

  it("gives every division a search title", () => {
    for (const division of divisions) {
      assert.ok(division.seoTitle.trim().length > 0, `${division.slug} has no seoTitle`);
    }
  });
});
