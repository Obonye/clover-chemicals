import { DESCRIPTION_MAX, SITE_NAME, categorySeo, clip, fitTitle, type SeoOverride } from "./seo.ts";

// Relative import (not "@/…") so the plain Node test runner can load this file.

/**
 * The SEO text and visible heading for the products page, which now stands in
 * for the old per-range pages: the title follows what is ticked in the filters.
 *
 *   one range                  indexed   "Cleaning Chemicals Suppliers in Botswana"
 *   one range + one brand      indexed   "Diversey Cleaning Chemicals in Botswana"
 *   one brand only             noindex   the brand's own page is the one to rank
 *   two or more of either      noindex   falls back to the plain page
 *   search word, sort, page 2+ noindex   (pure noise for search engines)
 *
 * A noindex view points its canonical at the plain listing, so the endless
 * filter combinations never count as separate pages.
 */

export type ListingCategory = {
  slug: string;
  label: string | null;
  description?: string | null;
  seo?: SeoOverride;
};

export type ListingBrand = { slug: string; name: string | null };

export type ListingState = {
  /** The listing's path, e.g. /chemical/products. */
  basePath: string;
  /** "Clover Chemicals": used when nothing specific is ticked. */
  divisionName: string;
  /** Ticked category and brand slugs. */
  categories: string[];
  brands: string[];
  /** A search word, the promotion switch, a non-default sort, or page 2 and up. */
  otherFilters?: boolean;
};

export type ListingKind = "all" | "range" | "range-brand" | "brand" | "mixed";

export type ListingSeo = {
  kind: ListingKind;
  /** Null for the plain listing: the page keeps its existing title. */
  title: string | null;
  description: string | null;
  canonical: string;
  noIndex: boolean;
  heading: string;
  intro: string | null;
};

const clean = (value: string | null | undefined): string => (value ?? "").replace(/\s+/g, " ").trim();

export function listingSeo(state: ListingState, categories: ListingCategory[], brands: ListingBrand[]): ListingSeo {
  const base = state.basePath;
  const category = state.categories.length === 1 ? categories.find((item) => item.slug === state.categories[0]) : undefined;
  const brand = state.brands.length === 1 ? brands.find((item) => item.slug === state.brands[0]) : undefined;
  const hasCategory = state.categories.length > 0;
  const hasBrand = state.brands.length > 0;

  const plain: ListingSeo = {
    kind: hasCategory || hasBrand ? "mixed" : "all",
    title: null,
    description: null,
    canonical: base,
    noIndex: hasCategory || hasBrand || Boolean(state.otherFilters),
    heading: `${state.divisionName} Products`,
    intro: null,
  };

  const unknownCategory = hasCategory && (state.categories.length > 1 || !category);
  const unknownBrand = hasBrand && (state.brands.length > 1 || !brand);

  if (unknownCategory || unknownBrand) return plain;

  const label = clean(category?.label);
  const brandName = clean(brand?.name);

  if (category && !brand && label) {
    const seo = categorySeo(category);

    return {
      kind: "range",
      title: seo.title,
      description: seo.description,
      canonical: `${base}?category=${encodeURIComponent(category.slug)}`,
      noIndex: seo.noIndex || Boolean(state.otherFilters),
      heading: label,
      intro: clean(category.description) || null,
    };
  }

  if (category && brand && label && brandName) {
    return {
      kind: "range-brand",
      title: fitTitle(`${brandName} ${label} in Botswana`),
      description: clip(
        `${brandName} ${label} supplied in Botswana by ${SITE_NAME}. Browse the range and request a quote.`,
        DESCRIPTION_MAX,
      ),
      canonical: `${base}?category=${encodeURIComponent(category.slug)}&brand=${encodeURIComponent(brand.slug)}`,
      noIndex: Boolean(state.otherFilters),
      heading: `${label} from ${brandName}`,
      intro: `${brandName} ${label} supplied in Botswana by ${SITE_NAME}.`,
    };
  }

  if (brand && !category && brandName) {
    return {
      kind: "brand",
      title: fitTitle(`${brandName} Products in Botswana`),
      description: clip(`${brandName} products supplied in Botswana by ${SITE_NAME}. Request a quote.`, DESCRIPTION_MAX),
      canonical: base,
      noIndex: true,
      heading: `${brandName} products`,
      intro: null,
    };
  }

  return plain;
}
