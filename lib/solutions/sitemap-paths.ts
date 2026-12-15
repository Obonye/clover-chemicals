// Relative-free on purpose: a plain function the Node test runner can load.

type SitemapSolution = {
  slug: string | null;
  division: string | null;
  reviewStatus?: string | null;
  seo?: { noIndex?: boolean | null } | null;
  _updatedAt?: string | null;
};

/** The URL segment for a Sanity division value. */
export const solutionDivisionSlug = (division: string | null | undefined): "chemical" | "medical" =>
  division === "medical" ? "medical" : "chemical";

/**
 * Solutions pages the sitemap may list: only Approved ones that aren't hidden
 * from search in Studio. The page route applies the same two rules, so the
 * sitemap and the page never disagree.
 */
export function solutionSitemapPaths(pages: SitemapSolution[]): { path: string; lastModified?: string }[] {
  return pages
    .filter((page) => page.slug && page.reviewStatus === "approved" && page.seo?.noIndex !== true)
    .map((page) => ({
      path: `/${solutionDivisionSlug(page.division)}/solutions/${page.slug}`,
      lastModified: page._updatedAt ?? undefined,
    }));
}
