/**
 * The catalogue visibility rules, as plain functions with no framework
 * imports so they can be tested on their own (rules.test.ts). Pages and
 * components never call these directly: they use lib/catalog/visibility.ts,
 * which feeds in the Vercel flag.
 */

/** The part of a Sanity category the rules need. */
export type CategoryReadiness = {
  slug?: string | null;
  /** "chemicals" or "medical". Medical requests go to the quote form (/rfq). */
  division?: string | null;
  /** Set by editors once a category's products are ready to show (CI-69).
   *  Missing counts as not ready. */
  catalogReady?: boolean | null;
};

/** A category is browsable only when the catalogue is on AND it's ready. */
export function browsable(catalogEnabled: boolean, category: CategoryReadiness | null | undefined): boolean {
  return catalogEnabled && category?.catalogReady === true;
}

/** The products listing a division's links belong to: /chemical/products,
 *  /medical/products. Chemicals is the default (and the only one with browsable
 *  products). */
export function listingBaseFor(division?: string | null): string {
  return division === "medical" ? "/medical/products" : "/chemical/products";
}

/**
 * Where a category's links go while it isn't browsable: the products page
 * filtered to that range, which shows an "add to my quote" panel instead of
 * products. Medical ranges go to the quote form (/rfq) with the range
 * preselected: Medical is quote-only (CI-41, CI-85).
 */
export function rangeHref(
  slug: string | null | undefined,
  division?: string | null,
  listingBase = listingBaseFor(division),
): string {
  if (division === "medical") {
    return slug ? `/rfq?category=${encodeURIComponent(slug)}` : "/rfq";
  }

  return slug ? `${listingBase}?category=${encodeURIComponent(slug)}` : listingBase;
}

/** Where a category's link goes: the products page filtered to it. A range that
 *  isn't browsable yet shows an "add to my quote" panel there (Medical goes to
 *  the quote form). There is no separate page per range. */
export function categoryHref(
  catalogEnabled: boolean,
  category: CategoryReadiness,
  listingBase = listingBaseFor(category.division),
): string {
  if (browsable(catalogEnabled, category)) {
    return category.slug ? `${listingBase}?category=${encodeURIComponent(category.slug)}` : listingBase;
  }

  return rangeHref(category.slug, category.division, listingBase);
}

/** Top-level categories only: drops subcategories (those with a parent). */
export function topLevel<T extends { parentSlug?: string | null }>(categories: T[]): T[] {
  return categories.filter((category) => !category.parentSlug);
}
