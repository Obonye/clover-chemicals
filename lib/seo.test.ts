import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  brandIsIndexable,
  brandSeo,
  categorySeo,
  clip,
  packsNotInName,
  productIsIndexable,
  productSeo,
  solutionSeo,
} from "./seo.ts";

const CLAIMS = /food[- ]grade|biodegradable|disinfect|hospital[- ]grade|certified|best|leading|cheapest/i;

describe("clip", () => {
  it("leaves short text alone and cuts long text at a word with an ellipsis", () => {
    assert.equal(clip("Short text", 60), "Short text");
    const out = clip("word ".repeat(40), 60);
    assert.ok(out.length <= 60);
    assert.ok(out.endsWith("…"));
  });
});

describe("brandSeo", () => {
  it("builds the title and description from the brand when nothing is typed in", () => {
    const seo = brandSeo({ name: "Diversey", about: "Cleaning and hygiene ranges for hotels." });

    assert.equal(seo.title, "Diversey Products in Botswana | Clover Industries");
    assert.equal(seo.description, "Cleaning and hygiene ranges for hotels.");
    assert.equal(seo.noIndex, false);
  });

  it("uses the editor's values over the template", () => {
    const seo = brandSeo({
      name: "Diversey",
      about: "Intro",
      seo: { title: "Custom title", description: "Custom description" },
    });

    assert.equal(seo.title, "Custom title");
    assert.equal(seo.description, "Custom description");
  });

  it("falls back to the description, then to a plain sentence", () => {
    assert.equal(brandSeo({ name: "Hach", description: "Water testing." }).description, "Water testing.");
    assert.match(brandSeo({ name: "Hach" }).description, /^Hach products supplied in Botswana/);
  });

  it("stays within the length limits", () => {
    const seo = brandSeo({ name: "Coopers Environmental Science International", about: "x ".repeat(200) });

    assert.ok(seo.title.length <= 60);
    assert.ok(seo.description.length <= 160);
  });

  it("is noindex with no intro or description, and indexable once there is one", () => {
    assert.equal(brandIsIndexable({ name: "Hach" }), false);
    assert.equal(brandSeo({ name: "Hach" }).noIndex, true);
    assert.equal(brandIsIndexable({ name: "Hach", description: "  " }), false);
    assert.equal(brandIsIndexable({ name: "Hach", about: "Water testing." }), true);
    assert.equal(brandSeo({ name: "Hach", about: "Water testing." }).noIndex, false);
  });

  it("honours the editor's hide-from-search switch even when the page has content", () => {
    assert.equal(brandSeo({ name: "Hach", about: "Water testing.", seo: { noIndex: true } }).noIndex, true);
  });
});

describe("categorySeo", () => {
  it("builds from the label and description", () => {
    const seo = categorySeo({ label: "Agricultural Chemicals", description: "Crop protection." });

    // Too long to add the site name, so the title is the main part alone.
    assert.equal(seo.title, "Agricultural Chemicals Suppliers in Botswana");
    assert.equal(categorySeo({ label: "Pool" }).title, "Pool Suppliers in Botswana | Clover Industries");
    assert.equal(seo.description, "Crop protection.");
  });
});

describe("productSeo", () => {
  it("builds the title with the category and keeps it within 60 characters", () => {
    const seo = productSeo({ name: "Mancozeb 80WP", categoryLabel: "Agro", description: "A fungicide." });

    assert.equal(seo.title, "Mancozeb 80WP – Agro | Clover Industries");
    assert.ok(productSeo({ name: "N".repeat(80), categoryLabel: "Agro" }).title.length <= 60);
  });

  it("includes the grade when set", () => {
    assert.match(productSeo({ name: "Caustic Soda", grade: "Technical" }).title, /^Caustic Soda \(Technical\)/);
  });

  it("does not repeat a pack size already in the name", () => {
    assert.deepEqual(packsNotInName("Clax Neutra 25lt", ["25 L", "5 L"]), ["5 L"]);
    assert.deepEqual(packsNotInName("Ethanol", ["750 mL"]), ["750 mL"]);
    const seo = productSeo({ name: "Diversan QC 25L", packLabels: ["25 L"] });

    assert.equal(seo.description, "Diversan QC 25L. Supplied in Botswana by Clover Industries. Request a quote.");
  });

  it("lists packs and brand when they add information", () => {
    const seo = productSeo({ name: "Suma Multi D2", brandName: "Diversey", packLabels: ["2 L", "5 L"] });

    assert.equal(
      seo.description,
      "Suma Multi D2 by Diversey, available in 2 L, 5 L. Supplied in Botswana by Clover Industries. Request a quote.",
    );
  });

  it("uses the real description when there is one", () => {
    assert.equal(productSeo({ name: "X", description: "A real description." }).description, "A real description.");
  });

  it("keeps thin products out of search until they have a description", () => {
    assert.equal(productIsIndexable({ name: "X" }), false);
    assert.equal(productSeo({ name: "X" }).noIndex, true);
    assert.equal(productIsIndexable({ name: "X", description: "Real text." }), true);
    assert.equal(productSeo({ name: "X", description: "Real text." }).noIndex, false);
  });
});

describe("solutionSeo", () => {
  it("uses the heading and the opening paragraph", () => {
    const seo = solutionSeo({ title: "Hospital hygiene solutions in Botswana", intro: "Cleaning products for hospitals." });

    assert.equal(seo.title, "Hospital hygiene solutions in Botswana | Clover Industries");
    assert.equal(seo.description, "Cleaning products for hospitals.");
    assert.equal(seo.noIndex, false);
  });

  it("lets the editor's SEO fields win", () => {
    assert.equal(solutionSeo({ title: "A", intro: "B", seo: { title: "Custom" } }).title, "Custom");
  });
});

describe("generated text", () => {
  it("never adds a claim the data doesn't make", () => {
    const texts = [
      brandSeo({ name: "Diversey" }),
      categorySeo({ label: "Laboratory" }),
      productSeo({ name: "Ethanol 99%", categoryLabel: "Laboratory", brandName: "Merck", packLabels: ["1 L"] }),
    ].flatMap((seo) => [seo.title, seo.description]);

    for (const text of texts) assert.doesNotMatch(text, CLAIMS);
  });
});
