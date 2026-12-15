/**
 * Read-only SEO data audit. Reads published Sanity content and reports what is
 * missing or suspicious. It changes nothing.
 *
 *   node --env-file=.env.local scripts/seo-audit.mjs
 *
 * Needs NEXT_PUBLIC_SANITY_PROJECT_ID and NEXT_PUBLIC_SANITY_DATASET (and
 * SANITY_API_READ_TOKEN if the dataset is private).
 */
import { createClient } from "@sanity/client";

import { brandIsIndexable, brandSeo, productIsIndexable, productSeo } from "../lib/seo.ts";

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? "qt8a89j9",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production",
  apiVersion: "2025-02-19",
  useCdn: false,
  token: process.env.SANITY_API_READ_TOKEN || undefined,
  perspective: "published",
});

const BASE = { ml: 1, l: 1000, lt: 1000, ltr: 1000, g: 1, kg: 1000 };
const KIND = { ml: "vol", l: "vol", lt: "vol", ltr: "vol", g: "mass", kg: "mass" };
const toBase = (value, unit) => {
  const u = String(unit).toLowerCase();
  return BASE[u] ? { kind: KIND[u], amount: Number(value) * BASE[u] } : null;
};

/** A size written in the name ("… 25lt", "x.075L") that no pack size matches. */
function packMismatch(product) {
  const match = /(\d*\.\d+|\d+)\s*(ml|ltr|lt|l|kg|g)\b/i.exec(product.name ?? "");
  const packs = (product.packSizes ?? []).map((p) => toBase(p.value, p.unit)).filter(Boolean);

  if (!match || packs.length === 0) return null;

  const wanted = toBase(match[1], match[2]);
  const ok = packs.some((p) => p.kind === wanted.kind && Math.abs(p.amount - wanted.amount) / wanted.amount < 0.01);

  return ok ? null : `name says ${match[0].trim()}, pack sizes: ${(product.packSizes ?? []).map((p) => p.label || `${p.value} ${p.unit}`).join(", ")}`;
}

const [brands, categories, products] = await Promise.all([
  client.fetch(`*[_type=="brand"]{_id,name,about,description,logo,"slug":slug.current,seo,"products":count(*[_type=="product" && brand._ref==^._id])}`),
  client.fetch(`*[_type=="productCategory"]{label,description,"slug":slug.current,catalogReady,seo}`),
  client.fetch(`*[_type=="product"]{_id,name,grade,description,image,itemCode,packSizes,"brand":brand->name,"category":category->label,seo}`),
]);

const section = (title, lines) => {
  console.log(`\n== ${title} (${lines.length})`);
  for (const line of lines.slice(0, 25)) console.log(`  - ${line}`);
  if (lines.length > 25) console.log(`  … and ${lines.length - 25} more`);
};

section("Brands that stay hidden from Google (no intro or description)", brands.filter((b) => !brandIsIndexable(b)).map((b) => b.name));
section("Brands with no logo", brands.filter((b) => !b.logo?.asset).map((b) => b.name));
section("Brands with no linked products", brands.filter((b) => b.products === 0).map((b) => b.name));
section("Categories not marked ready to show products", categories.filter((c) => c.catalogReady !== true).map((c) => c.label));

section("Products with no brand", products.filter((p) => !p.brand).map((p) => p.name));
section("Products with no description (kept out of search)", products.filter((p) => !productIsIndexable(p)).map((p) => p.name));
section("Products with no image", products.filter((p) => !p.image?.asset).map((p) => p.name));
section("Products with no pack size", products.filter((p) => !(p.packSizes ?? []).length).map((p) => p.name));
section("Pack size does not match the size in the name (check the data)", products.flatMap((p) => {
  const issue = packMismatch(p);
  return issue ? [`${p.name}: ${issue}`] : [];
}));

const titles = new Map();
for (const p of products) {
  const t = productSeo({ name: p.name, grade: p.grade, categoryLabel: p.category, brandName: p.brand, seo: p.seo }).title;
  titles.set(t, [...(titles.get(t) ?? []), p.name]);
}
section("Duplicate generated product titles", [...titles].filter(([, names]) => names.length > 1).map(([t, names]) => `${t} (${names.length} products)`));

const lengthIssues = [
  ...brands.map((b) => [b.name, brandSeo(b)]),
].filter(([, s]) => s.title.length > 60 || s.description.length > 160).map(([n]) => n);
section("Brand titles or descriptions over the length limit", lengthIssues);

console.log(`\nTotals: ${brands.length} brands, ${categories.length} categories, ${products.length} products.`);
