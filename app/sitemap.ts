import type { MetadataRoute } from "next";

import { branches } from "@/config/branches";
import { SITE_URL } from "@/config/site";
import { divisions } from "@/config/divisions";
import { brandSitemapPaths } from "@/lib/brands/sitemap-paths";
import { catalogSitemapPaths } from "@/lib/catalog/sitemap-paths";
import { solutionSitemapPaths } from "@/lib/solutions/sitemap-paths";
import { getCatalog } from "@/lib/catalog/visibility";
import type { Brand } from "@/sanity/lib/types";
import { loadCatalogQuery } from "@/sanity/lib/fetch";
import { BRANDS_QUERY, CATEGORY_SLUGS_QUERY, PRODUCT_SLUGS_QUERY, SOLUTIONS_QUERY } from "@/sanity/lib/queries";

// Per request, because which product pages exist depends on the catalogue
// flag and on each category's `catalogReady` (CI-77).
export const dynamic = "force-dynamic";

// News articles aren't included: app/news/page.tsx still reads a hardcoded
// placeholder list, and there's no app/news/[slug] route to point at yet
// (see CI-13). Add "/news/${slug}" here once that route ships.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getCatalog();
  const [categorySlugs, productSlugs, brands, solutions] = await Promise.all([
    loadCatalogQuery<{ slug: string | null; catalogReady: boolean | null }[]>(CATEGORY_SLUGS_QUERY, {
      perspective: "published",
      stega: false,
    }),
    loadCatalogQuery<{ category: string | null; product: string | null; categoryReady: boolean | null }[]>(PRODUCT_SLUGS_QUERY, {
      perspective: "published",
      stega: false,
    }),
    loadCatalogQuery<Brand[]>(BRANDS_QUERY, {
      perspective: "published",
      stega: false,
    }),
    loadCatalogQuery<Parameters<typeof solutionSitemapPaths>[0]>(SOLUTIONS_QUERY, {
      perspective: "published",
      stega: false,
    }),
  ]);

  const staticPaths = ["/", "/about", "/contact", "/locations", ...branches.map((branch) => `/locations/${branch.slug}`)];

  const divisionPaths = divisions.flatMap((d) => [`/${d.slug}`, `/${d.slug}/products`]);

  // Only browsable categories and their products (lib/catalog/sitemap-paths.ts):
  // a category that redirects to the quote form stays out of the index.
  const catalogPaths = catalogSitemapPaths({
    enabled: catalog.enabled,
    categories: categorySlugs,
    products: productSlugs,
  });

  // Brand pages with content (lib/brands/sitemap-paths.ts), dated from Sanity.
  const brandEntries = brandSitemapPaths(brands).map((entry) => ({
    url: `${SITE_URL}${entry.path}`,
    ...(entry.lastModified ? { lastModified: entry.lastModified } : {}),
  }));

  // Approved solutions pages only (lib/solutions/sitemap-paths.ts).
  const solutionEntries = solutionSitemapPaths(solutions).map((entry) => ({
    url: `${SITE_URL}${entry.path}`,
    ...(entry.lastModified ? { lastModified: entry.lastModified } : {}),
  }));

  return [
    ...[...staticPaths, ...divisionPaths, ...catalogPaths].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...brandEntries,
    ...solutionEntries,
  ];
}
