import { loadCatalogQuery } from "@/sanity/lib/fetch";
import type { BrandProduct, BrandWithProducts, ProductWithCategory } from "@/sanity/lib/types";

/**
 * TEMPORARY, development only. Fills in a brand page's empty parts (About
 * text and linked products) so the full layout can be seen before Clover has
 * entered any. Nothing here is written to Sanity.
 *
 * - Runs only under `next dev` (NODE_ENV === "development"); in a production
 *   build the brand is returned untouched.
 * - Never overwrites a field that has real data.
 * - Products are REAL products picked by name, so their links open real pages.
 *   Brands with no name pattern below keep an empty product list.
 * - Set NEXT_PUBLIC_FAKE_PRODUCT_DATA=off in .env.local to switch it off.
 *
 * Delete this file, and its one call in app/brands/[slug]/page.tsx, when no
 * longer needed.
 */

// Words a brand's products start with, as in docs/brand-mapping-proposal.csv.
const PATTERNS: Record<string, string[]> = {
  diversey: ["suma*", "clax*", "taski*", "diversan*", "odorite*"],
  "kimberly-clark-professional": ["kleenex*", "scott*", "wypall*", "kimdri*"],
  "columbus-cleaning-solutions": ["columbus*"],
  "coopers-environmental-science": ["coopers*"],
};

const SAMPLE_ABOUT = [
  "Sample copy for layout only. The intro is written by Clover in Studio and also feeds the page's meta description when no SEO text is set.",
  "Two or three short paragraphs: what the brand is known for, which sectors it serves in Botswana, and how Clover supports it.",
].join("\n\n");

/** One `match` per pattern: GROQ doesn't match against an array parameter. */
const productsByPattern = (count: number) => /* groq */ `
  *[_type == "product" && (${Array.from({ length: count }, (_, i) => `name match $p${i}`).join(" || ")}) && defined(slug.current) && defined(category->slug.current)] | order(name asc) [0...100] {
    _id,
    name,
    "slug": slug.current,
    packSizes[]{ _key, value, unit, label },
    image,
    "category": category->{
      _id, label, "slug": slug.current, division, description, image, catalogReady
    }
  }
`;

export async function withFakeBrand(brand: BrandWithProducts): Promise<BrandWithProducts> {
  if (process.env.NODE_ENV !== "development" || process.env.NEXT_PUBLIC_FAKE_PRODUCT_DATA === "off") return brand;

  const patterns = brand.slug ? PATTERNS[brand.slug] : undefined;
  let products = brand.products;

  if (products.length === 0 && patterns) {
    const found = await loadCatalogQuery<BrandProduct[]>(productsByPattern(patterns.length), {
      params: Object.fromEntries(patterns.map((pattern, i) => [`p${i}`, pattern])),
    });

    // Treat the products' categories as ready, so the sample list shows
    // whatever their real `catalogReady` is.
    products = found.map((product) => ({
      ...product,
      category: product.category ? { ...product.category, catalogReady: true } : null,
    }));
  }

  return {
    ...brand,
    about: brand.about?.trim() || brand.description?.trim() ? brand.about : SAMPLE_ABOUT,
    products,
  };
}

const BRAND_NAMES: Record<string, string> = {
  diversey: "Diversey",
  "kimberly-clark-professional": "Kimberly-Clark Professional",
  "columbus-cleaning-solutions": "Columbus Cleaning Solutions",
  "coopers-environmental-science": "Coopers Environmental Science",
};

/**
 * Dev only: tags products that have no brand yet with the one their name
 * suggests, so the products page's brand filter has something to show. Never
 * overrides a real brand; a no-op in production.
 */
export function withFakeBrandLinks(products: ProductWithCategory[]): ProductWithCategory[] {
  if (process.env.NODE_ENV !== "development" || process.env.NEXT_PUBLIC_FAKE_PRODUCT_DATA === "off") return products;

  const rules = Object.entries(PATTERNS).map(([slug, patterns]) => ({
    slug,
    regex: new RegExp(`^(${patterns.map((pattern) => pattern.replace("*", "")).join("|")})`, "i"),
  }));

  return products.map((product) => {
    if (product.brandSlug) return product;

    const rule = rules.find(({ regex }) => regex.test(product.name ?? ""));

    return rule ? { ...product, brand: BRAND_NAMES[rule.slug], brandSlug: rule.slug } : product;
  });
}
