import { brandIsIndexable, type SeoOverride } from "../seo.ts";

// Relative import (not "@/…") so the plain Node test runner can load this file.

type SitemapBrand = {
  slug: string | null;
  name: string | null;
  about?: string | null;
  description?: string | null;
  seo?: SeoOverride;
  _updatedAt?: string | null;
};

export type BrandSitemapEntry = { path: string; lastModified?: string };

/**
 * The brand URLs the sitemap may list. A brand appears once its page is
 * indexable (it has an intro or a description and isn't switched off in
 * Studio): the same rule that decides the page's robots tag, so the sitemap
 * and the page never disagree. /brands is listed when at least one brand is.
 */
export function brandSitemapPaths(brands: SitemapBrand[]): BrandSitemapEntry[] {
  const entries = brands
    .filter((brand): brand is SitemapBrand & { slug: string } => Boolean(brand.slug))
    .filter((brand) => brandIsIndexable(brand) && brand.seo?.noIndex !== true)
    .map((brand) => ({ path: `/brands/${brand.slug}`, lastModified: brand._updatedAt ?? undefined }));

  return entries.length > 0 ? [{ path: "/brands" }, ...entries] : [];
}
