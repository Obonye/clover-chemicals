import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { clampPage, pageCount, pageItems, pageSlice, parsePage } from "./pagination.ts";

describe("pageCount", () => {
  it("rounds up and never returns less than one page", () => {
    assert.equal(pageCount(0, 24), 1);
    assert.equal(pageCount(24, 24), 1);
    assert.equal(pageCount(25, 24), 2);
    assert.equal(pageCount(428, 24), 18);
  });
});

describe("clampPage", () => {
  it("keeps the page inside the range", () => {
    assert.equal(clampPage(0, 5), 1);
    assert.equal(clampPage(9, 5), 5);
    assert.equal(clampPage(3, 5), 3);
    assert.equal(clampPage(Number.NaN, 5), 1);
  });
});

describe("parsePage", () => {
  it("reads positive integers and falls back to page 1", () => {
    assert.equal(parsePage("3"), 3);
    assert.equal(parsePage(undefined), 1);
    assert.equal(parsePage("abc"), 1);
    assert.equal(parsePage("-2"), 1);
    assert.equal(parsePage("0"), 1);
  });
});

describe("pageSlice", () => {
  it("returns the items for that page", () => {
    const items = Array.from({ length: 50 }, (_, i) => i);

    assert.deepEqual(pageSlice(items, 1, 24), items.slice(0, 24));
    assert.deepEqual(pageSlice(items, 3, 24), [48, 49]);
  });
});

describe("pageItems", () => {
  it("lists every page when there are few", () => {
    assert.deepEqual(pageItems(1, 1), [1]);
    assert.deepEqual(pageItems(4, 7), [1, 2, 3, 4, 5, 6, 7]);
  });

  it("collapses gaps around the current page", () => {
    assert.deepEqual(pageItems(6, 18), [1, "ellipsis", 5, 6, 7, "ellipsis", 18]);
  });

  it("shows a run of five near the ends", () => {
    assert.deepEqual(pageItems(1, 18), [1, 2, 3, 4, 5, "ellipsis", 18]);
    assert.deepEqual(pageItems(18, 18), [1, "ellipsis", 14, 15, 16, 17, 18]);
  });

  it("fills a one-page gap with the page instead of an ellipsis", () => {
    assert.deepEqual(pageItems(4, 18), [1, 2, 3, 4, 5, "ellipsis", 18]);
  });
});
