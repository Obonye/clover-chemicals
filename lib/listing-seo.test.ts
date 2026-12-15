import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { listingSeo } from "./listing-seo.ts";

const categories = [
  { slug: "cleaning-chemicals", label: "Cleaning Chemicals", description: "Everyday cleaning." },
  { slug: "brushware", label: "Brushware" },
  { slug: "hidden", label: "Hidden", seo: { noIndex: true } },
];
const brands = [
  { slug: "diversey", name: "Diversey" },
  { slug: "kimberly-clark-professional", name: "Kimberly-Clark Professional" },
];
const base = { basePath: "/chemical/products", divisionName: "Clover Chemicals" };

describe("listingSeo", () => {
  it("leaves the plain listing alone", () => {
    const seo = listingSeo({ ...base, categories: [], brands: [] }, categories, brands);

    assert.equal(seo.title, null);
    assert.equal(seo.noIndex, false);
    assert.equal(seo.canonical, "/chemical/products");
    assert.equal(seo.heading, "Clover Chemicals Products");
  });

  it("indexes one range, with its own title, intro and canonical", () => {
    const seo = listingSeo({ ...base, categories: ["cleaning-chemicals"], brands: [] }, categories, brands);

    assert.equal(seo.kind, "range");
    assert.equal(seo.title, "Cleaning Chemicals Suppliers in Botswana | Clover Industries");
    assert.equal(seo.noIndex, false);
    assert.equal(seo.canonical, "/chemical/products?category=cleaning-chemicals");
    assert.equal(seo.heading, "Cleaning Chemicals");
    assert.equal(seo.intro, "Everyday cleaning.");
  });

  it("indexes one range with one brand", () => {
    const seo = listingSeo({ ...base, categories: ["cleaning-chemicals"], brands: ["diversey"] }, categories, brands);

    assert.equal(seo.kind, "range-brand");
    assert.equal(seo.title, "Diversey Cleaning Chemicals in Botswana | Clover Industries");
    assert.equal(seo.noIndex, false);
    assert.equal(seo.canonical, "/chemical/products?category=cleaning-chemicals&brand=diversey");
    assert.equal(seo.heading, "Cleaning Chemicals from Diversey");
  });

  it("keeps a brand-only view out of search, pointing at the plain listing", () => {
    const seo = listingSeo({ ...base, categories: [], brands: ["diversey"] }, categories, brands);

    assert.equal(seo.kind, "brand");
    assert.equal(seo.noIndex, true);
    assert.equal(seo.canonical, "/chemical/products");
    assert.equal(seo.heading, "Diversey products");
  });

  it("falls back to the plain page for several ranges or several brands", () => {
    const ranges = listingSeo({ ...base, categories: ["cleaning-chemicals", "brushware"], brands: [] }, categories, brands);
    const many = listingSeo({ ...base, categories: [], brands: ["diversey", "kimberly-clark-professional"] }, categories, brands);

    for (const seo of [ranges, many]) {
      assert.equal(seo.kind, "mixed");
      assert.equal(seo.title, null);
      assert.equal(seo.noIndex, true);
      assert.equal(seo.canonical, "/chemical/products");
      assert.equal(seo.heading, "Clover Chemicals Products");
    }
  });

  it("treats an unknown slug as a plain, noindex page", () => {
    const seo = listingSeo({ ...base, categories: ["nope"], brands: [] }, categories, brands);

    assert.equal(seo.noIndex, true);
    assert.equal(seo.title, null);
  });

  it("noindexes a search word, sort or later page even on an otherwise indexed view", () => {
    const seo = listingSeo(
      { ...base, categories: ["cleaning-chemicals"], brands: ["diversey"], otherFilters: true },
      categories,
      brands,
    );

    assert.equal(seo.noIndex, true);
  });

  it("respects an editor's noindex on a range", () => {
    assert.equal(listingSeo({ ...base, categories: ["hidden"], brands: [] }, categories, brands).noIndex, true);
  });

  it("keeps every title within 60 characters", () => {
    const long = [{ slug: "x", label: "Extremely Long Industrial Cleaning Chemicals Range" }];
    const named = [{ slug: "y", name: "A Very Long Brand Name Incorporated" }];

    assert.ok(listingSeo({ ...base, categories: ["x"], brands: ["y"] }, long, named).title!.length <= 60);
  });
});
