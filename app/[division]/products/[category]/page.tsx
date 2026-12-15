import { notFound, permanentRedirect, redirect } from "next/navigation";

import { getDivisionBySanityValue } from "@/config/divisions";
import { getCatalog } from "@/lib/catalog/visibility";
import { loadCatalogQuery } from "@/sanity/lib/fetch";
import { CATEGORY_QUERY } from "@/sanity/lib/queries";
import type { CategoryWithProducts } from "@/sanity/lib/types";

type Props = {
  params: Promise<{ division: string; category: string }>;
};

/**
 * There is no page per range any more: a range is the products page filtered to
 * it (/chemical/products?category=<slug>), which carries the range's SEO title,
 * description and heading. This route only keeps old links working.
 *
 * A browsable range gets a permanent (308) redirect so search engines move the
 * old address over. A range that isn't browsable yet gets a temporary (307) one
 * to the quote panel, so nothing caches it for after launch (CI-71).
 */
export default async function CategoryRedirect({ params }: Props) {
  const { division: divisionSlug, category } = await params;
  const active = await loadCatalogQuery<CategoryWithProducts | null>(CATEGORY_QUERY, { params: { slug: category } });

  if (!active) notFound();

  // A category lives under its own division's listing, whatever the old link said.
  const ownDivision = active.division ? getDivisionBySanityValue(active.division) : undefined;
  const catalog = await getCatalog();
  const target = catalog.hrefFor(active, `/${ownDivision?.slug ?? divisionSlug}/products`);

  if (catalog.isBrowsable(active)) permanentRedirect(target);

  redirect(target);
}
