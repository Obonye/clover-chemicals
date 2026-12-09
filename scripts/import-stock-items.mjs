#!/usr/bin/env node
/**
 * Import products from the "List of Stock Items" workbook into Sanity.
 *
 *   node scripts/import-stock-items.mjs "<path to .xlsx>"          # dry run (default)
 *   node scripts/import-stock-items.mjs "<path to .xlsx>" --write  # create draft products
 *
 * - Each sheet is one product category (see SHEET_TO_CATEGORY below).
 * - Rows are read under the "Item Code" / "Item Description" header.
 * - Products are created as DRAFTS (drafts.product-<code>), so nothing goes
 *   live until an editor fills in the required fields (description, grade,
 *   pack sizes, image) and publishes.
 * - Safe to re-run: items whose itemCode already exists in Sanity are skipped
 *   and existing documents are never overwritten.
 * - Sheets whose category slug does not exist in Sanity are skipped and
 *   reported. Create the category in the Studio, then re-run.
 *
 * Needs SANITY_API_WRITE_TOKEN (Editor token) in .env.local for --write.
 */
import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { createClient } from "@sanity/client";
import ExcelJS from "exceljs";

// Sheet name -> productCategory slug. One category per sheet, named after the
// sheet's title row in the workbook. Nothing else is ever assigned.
const SHEET_TO_CATEGORY = {
  CHEMAGPEST: "pesticides-and-herbicides", // "Pesticides and Herbicides"
  CHEMHYBRUSH: "brushware", // "Brushwear"
  CHEMHYCLEAN: "cleaning-chemicals", // "Cleaning Chemicals"
  CHEMHYSPCHEM: "specialty-chemicals", // "Specialies Chemicals" (sic)
  CHEMHYPAPER: "paper-products", // "Paper Products"
  "MFG & RM": "industrial-chemicals", // "Industrial Chemicals"
};

for (const f of [".env.local", ".env.development.local"]) {
  if (existsSync(f)) process.loadEnvFile(f);
}

const args = process.argv.slice(2);
const write = args.includes("--write");
const file = args.find((a) => !a.startsWith("--"));

if (!file) {
  console.error('Usage: node scripts/import-stock-items.mjs "<file.xlsx>" [--write]');
  process.exit(1);
}

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: "2025-02-19",
  token: process.env.SANITY_API_WRITE_TOKEN || process.env.SANITY_API_READ_TOKEN,
  useCdn: false,
  perspective: "raw", // include drafts so existing drafts/categories are seen
});

if (write && !process.env.SANITY_API_WRITE_TOKEN) {
  console.error("--write needs SANITY_API_WRITE_TOKEN in .env.local");
  process.exit(1);
}

const cellText = (cell) => String(cell?.text ?? cell?.value ?? "").trim();

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);

const docIdFor = (code) => `product-${code.replace(/[^A-Za-z0-9_-]+/g, "-")}`;

/** Best-effort pack size from the description, e.g. "Doom 300ml", "Pinefresh 25lt". */
function parsePackSize(name) {
  const re = /(\d+(?:\.\d+)?)\s*(ml|ltr|lt|l|kg|gm|g)\b/gi;
  let m;
  let last;
  while ((m = re.exec(name))) last = m;
  if (!last) return null;
  const value = Number(last[1]);
  const raw = last[2].toLowerCase();
  const unit = { ml: "mL", l: "L", lt: "L", ltr: "L", kg: "kg", g: "g", gm: "g" }[raw];
  return value > 0 ? { _key: "p1", _type: "packSize", value, unit } : null;
}

async function readWorkbook() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(resolve(file));
  const rows = [];
  wb.eachSheet((ws) => {
    let codeCol = 0;
    let nameCol = 0;
    let headerRow = 0;
    ws.eachRow((row, n) => {
      if (headerRow) return;
      row.eachCell((cell, c) => {
        const t = cellText(cell).toLowerCase();
        if (t === "item code") codeCol = c;
        if (t === "item description") nameCol = c;
      });
      if (codeCol && nameCol) headerRow = n;
    });
    if (!headerRow) {
      console.warn(`! Sheet "${ws.name}": no "Item Code" header found, skipped`);
      return;
    }
    for (let n = headerRow + 1; n <= ws.rowCount; n++) {
      const row = ws.getRow(n);
      const itemCode = cellText(row.getCell(codeCol));
      const name = cellText(row.getCell(nameCol)).replace(/\s+/g, " ");
      if (!itemCode && !name) continue;
      rows.push({ sheet: ws.name, row: n, itemCode, name });
    }
  });
  return rows;
}

const rows = await readWorkbook();

const [categories, existing] = await Promise.all([
  client.fetch(`*[_type == "productCategory"]{_id, "slug": slug.current}`),
  client.fetch(`*[_type == "product"]{"itemCode": itemCode, "slug": slug.current}`),
]);
const publishedIds = new Set(
  categories.filter((c) => !c._id.startsWith("drafts.")).map((c) => c._id),
);
const categoryBySlug = new Map(
  categories.map((c) => [c.slug, c._id.replace(/^drafts\./, "")]),
);
// Sanity rejects strong references to unpublished documents. For categories
// that are still drafts, use a weak reference that strengthens on publish.
const categoryRef = (id) =>
  publishedIds.has(id)
    ? { _type: "reference", _ref: id }
    : {
        _type: "reference",
        _ref: id,
        _weak: true,
        _strengthenOnPublish: { type: "productCategory" },
      };
const knownCodes = new Set(existing.map((p) => p.itemCode).filter(Boolean));
const usedSlugs = new Set(existing.map((p) => p.slug).filter(Boolean));

const summary = {};
const problems = [];
const docs = [];
const seenCodes = new Set();

for (const r of rows) {
  const s = (summary[r.sheet] ??= { rows: 0, ready: 0, skipped: 0 });
  s.rows++;

  const slug = SHEET_TO_CATEGORY[r.sheet];
  const categoryId = slug && categoryBySlug.get(slug);
  if (!categoryId) {
    s.skipped++;
    continue; // reported once per sheet below
  }
  if (!r.itemCode || !r.name) {
    s.skipped++;
    problems.push(`${r.sheet} row ${r.row}: missing ${r.itemCode ? "description" : "item code"}`);
    continue;
  }
  if (seenCodes.has(r.itemCode)) {
    s.skipped++;
    problems.push(`${r.sheet} row ${r.row}: duplicate item code ${r.itemCode} in workbook`);
    continue;
  }
  seenCodes.add(r.itemCode);
  if (knownCodes.has(r.itemCode)) {
    s.skipped++;
    continue; // already imported
  }

  let productSlug = slugify(r.name) || slugify(r.itemCode);
  if (usedSlugs.has(productSlug)) productSlug = `${productSlug}-${slugify(r.itemCode)}`.slice(0, 96);
  usedSlugs.add(productSlug);

  const pack = parsePackSize(r.name);
  docs.push({
    _id: `drafts.${docIdFor(r.itemCode)}`,
    _type: "product",
    name: r.name,
    itemCode: r.itemCode,
    slug: { _type: "slug", current: productSlug },
    category: categoryRef(categoryId),
    available: true,
    ...(pack ? { packSizes: [pack] } : {}),
  });
  s.ready++;
}

console.log(`\nWorkbook: ${file}`);
console.table(summary);
for (const [sheet, slug] of Object.entries(SHEET_TO_CATEGORY)) {
  if (summary[sheet] && !categoryBySlug.has(slug)) {
    console.warn(`! Sheet "${sheet}": category "${slug}" not found in Sanity, all rows skipped`);
  }
}
for (const p of problems) console.warn(`! ${p}`);
console.log(`\n${docs.length} new draft product(s) ${write ? "to create" : "would be created"}.`);

if (!write) {
  console.log("Dry run only. Re-run with --write to import.");
  process.exit(0);
}

const BATCH = 100;
let created = 0;
for (let i = 0; i < docs.length; i += BATCH) {
  const tx = client.transaction();
  for (const d of docs.slice(i, i + BATCH)) tx.createIfNotExists(d);
  await tx.commit({ visibility: "async" });
  created += Math.min(BATCH, docs.length - i);
  console.log(`  ${created}/${docs.length}`);
}
console.log("Done. Review the drafts in the Studio, fill in the required fields, then publish.");
