import type { Product, ProductDocument, SanityImage } from "@/sanity/lib/types";

/**
 * TEMPORARY, development only. Fills in the product fields that are still
 * empty in Sanity (description, pictures, documents, brand...) so the product
 * drawer can be seen with content in it. Nothing here is written to Sanity.
 *
 * - Runs only under `next dev` (NODE_ENV === "development"); in a production
 *   build the first line returns the product untouched.
 * - Never overwrites a field that already has real data.
 * - Set NEXT_PUBLIC_FAKE_PRODUCT_DATA=off in .env.local to switch it off.
 * - Which products get which data depends on a hash of their id, so every
 *   level of fullness shows up, including the "nothing to show" case.
 *
 * Delete this file, and its one call in components/product-card.tsx, when no
 * longer needed. The "dev:" image handling in sanity/lib/image.ts goes too.
 */

const PICTURES = [
  "/products/cleaning_products_clover.jpeg",
  "/products/air_freshner_clover.jpeg",
  "/products/clover_windex.jpeg",
  "/products/pure_lawn_clover.jpeg",
];

const hash = (value: string) => Array.from(value).reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);

const picture = (index: number, alt: string): SanityImage & { _key: string } => ({
  _key: `dev-${index}`,
  _type: "image",
  alt,
  asset: { _type: "reference", _ref: `dev:${PICTURES[index % PICTURES.length]}` },
});

const document = (key: string, type: ProductDocument["type"], filename: string, size: number): ProductDocument => ({
  _key: key,
  type,
  title: null,
  language: "English",
  revisionDate: "2026-03-01",
  url: "#",
  size,
  filename,
});

export function withFakeProductData(product: Product): Product {
  if (process.env.NODE_ENV !== "development" || process.env.NEXT_PUBLIC_FAKE_PRODUCT_DATA === "off") {
    return product;
  }

  const name = product.name ?? "This product";
  const seed = hash(product._id);
  // 0: nothing extra (the all-hidden case) · 1: description only · 2: pictures
  // + grade · 3: everything · 4: description + SDS · 5: pictures + two documents
  const tier = seed % 6;
  const pick = seed % PICTURES.length;

  const description = `SAMPLE TEXT. ${name} is a general purpose product for commercial and institutional use. Suitable for daily use; dilute as directed on the label and always follow the safety data sheet.`;
  const gallery = [picture(pick + 1, `${name}, side view`), picture(pick + 2, `${name}, label close-up`)];

  const fake: Partial<Product> = {};

  if (tier >= 1 && tier !== 2 && tier !== 5) fake.description = description;
  if (tier === 2 || tier === 3 || tier === 5) {
    fake.image = picture(pick, name);
    fake.gallery = tier === 3 ? [...gallery, picture(pick + 3, `${name}, in use`)] : gallery;
  }
  if (tier === 2 || tier === 3) fake.grade = "Professional Grade";
  if (tier === 3) {
    fake.brand = "Clover (sample)";
    fake.casNumber = "67-63-0";
    fake.formula = "C3H8O";
    fake.applications = [
      "Daily surface cleaning in kitchens and washrooms",
      "Food-service and hospitality premises",
      "Light industrial maintenance",
    ];
  }
  if (tier === 3) {
    fake.documents = [
      document("dev-sds", "sds", "sample-sds.pdf", 482113),
      document("dev-spec", "spec-sheet", "sample-spec-sheet.pdf", 1250000),
      document("dev-label", "label", "sample-label.pdf", 91000),
    ];
  }
  if (tier === 4) fake.documents = [document("dev-sds", "sds", "sample-sds.pdf", 482113)];
  if (tier === 5) {
    fake.documents = [
      document("dev-spec", "spec-sheet", "sample-spec-sheet.pdf", 1250000),
      document("dev-cert", "certificate", "sample-certificate.pdf", 310000),
    ];
  }

  // Real data always wins: only fill what is empty.
  const filled = { ...product };

  for (const [key, value] of Object.entries(fake) as [keyof Product, unknown][]) {
    const current = product[key];
    const empty = current == null || current === "" || (Array.isArray(current) && current.length === 0);

    if (empty) (filled as Record<string, unknown>)[key] = value;
  }

  return filled;
}
