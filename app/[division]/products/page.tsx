import type { Metadata } from "next";

import { notFound } from "next/navigation";
import { stegaClean } from "next-sanity";

import { CategoryDirectory } from "@/components/category-directory";
import { ProductCatalogue } from "@/components/product-catalogue";
import { RangeQuoteFromUrl } from "@/components/rfq/range-quote-modal";
import { getDivision } from "@/config/divisions";
import { withFakeBrandLinks } from "@/lib/dev/fake-brand-data";
import { getCatalog } from "@/lib/catalog/visibility";
import { pendingRanges } from "@/lib/catalog/pending";
import { parsePage } from "@/lib/pagination";
import { listingSeo } from "@/lib/listing-seo";
import { toMetadata } from "@/lib/seo-metadata";
import { loadCatalogQuery } from "@/sanity/lib/fetch";
import { ALL_PRODUCTS_QUERY, BRANDS_QUERY, CATEGORIES_QUERY } from "@/sanity/lib/queries";
import type { Brand, ProductCategory, ProductWithCategory } from "@/sanity/lib/types";

type Props = {
  params: Promise<{ division: string }>;
  searchParams: Promise<{
    q?: string;
    category?: string;
    brand?: string;
    promotion?: string;
    sort?: string;
    page?: string;
  }>;
};

const slugList = (value?: string): string[] =>
  (value ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter((slug) => slug && slug !== "all");

/**
 * There is no page per range, so this page carries each range's SEO: one
 * ticked range uses that range's title and description, a range plus one brand
 * uses both names, and anything more (several ranges or brands, a search, a
 * sort, page 2) stays out of search results. See lib/listing-seo.ts.
 */
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ division: slug }, sp] = await Promise.all([params, searchParams]);
  const division = getDivision(slug);

  if (!division) return {};

  const base = `/${division.slug}/products`;
  const plain: Metadata = { title: "Products", alternates: { canonical: base } };
  const catalog = await getCatalog();

  if (!catalog.enabled) return plain;

  const [allCategories, brands] = await Promise.all([
    loadCatalogQuery<ProductCategory[]>(CATEGORIES_QUERY),
    loadCatalogQuery<Brand[]>(BRANDS_QUERY),
  ]);
  const categories = allCategories.filter(
    (category) => category.division === division.sanityDivision && catalog.isBrowsable(category),
  );
  const seo = listingSeo(
    {
      basePath: base,
      divisionName: division.name,
      categories: slugList(sp.category),
      brands: slugList(sp.brand),
      otherFilters:
        Boolean(sp.q?.trim()) || sp.promotion === "true" || (Boolean(sp.sort) && sp.sort !== "name") || parsePage(sp.page) > 1,
    },
    categories.map((category) => ({
      slug: stegaClean(category.slug ?? ""),
      label: stegaClean(category.label ?? ""),
      description: stegaClean(category.description ?? ""),
      seo: category.seo,
    })),
    brands.map((brand) => ({ slug: stegaClean(brand.slug ?? ""), name: stegaClean(brand.name ?? "") })),
  );

  if (!seo.title || !seo.description) {
    return { ...plain, alternates: { canonical: seo.canonical }, ...(seo.noIndex ? { robots: { index: false, follow: true } } : {}) };
  }

  return toMetadata(
    { title: seo.title, description: seo.description, noIndex: seo.noIndex },
    { canonical: seo.canonical },
  );
}

export default async function DivisionProductsPage({ params, searchParams }: Props) {
  const [{ division: slug }, sp] = await Promise.all([params, searchParams]);
  const division = getDivision(slug);

  if (!division) notFound();

  const catalog = await getCatalog();
  const allCategories = await loadCatalogQuery<ProductCategory[]>(CATEGORIES_QUERY);

  // Products hidden, or on but none of this division's categories is ready
  // yet: just its ranges, each leading to a quote request.
  const divisionCategories = allCategories.filter((category) => category.division === division.sanityDivision);
  const listingBase = `/${division.slug}/products`;
  // Ranges not listed yet: offered as "add to my quote" instead of products.
  const pending = pendingRanges(divisionCategories, catalog.isBrowsable);
  const chosen = pending.find((category) => stegaClean(category.slug ?? "") === sp.category);

  if (!catalog.enabled || !divisionCategories.some((category) => catalog.isBrowsable(category))) {
    return (
      <>
        {chosen && (
          <RangeQuoteFromUrl
            basePath={listingBase}
            range={{ slug: chosen.slug ?? "", name: chosen.label ?? "this range" }}
          />
        )}
        <CategoryDirectory
          heading={`${division.name} product ranges`}
          items={divisionCategories.map((category) => {
            const range = pending.find((item) => item._id === category._id);

            return {
              category,
              href: catalog.hrefFor(category, listingBase),
              range: range?.slug ? { slug: range.slug, name: range.label ?? "this range" } : null,
            };
          })}
        />
      </>
    );
  }

  // Only categories marked ready show their products.
  const categories = allCategories.filter((category) => catalog.isBrowsable(category));
  // withFakeBrandLinks: TEMPORARY dev-only brand tags (lib/dev/fake-brand-data.ts); a no-op in production.
  const products = withFakeBrandLinks(await loadCatalogQuery<ProductWithCategory[]>(ALL_PRODUCTS_QUERY)).filter(
    (product) => catalog.isBrowsable(product.category),
  );

  return (
    <>
      <ProductCatalogue
        basePath={listingBase}
        categories={categories}
        divisionName={division.name}
        initialBrand={sp.brand ?? ""}
        initialCategory={sp.category ?? "all"}
        initialOnPromotion={sp.promotion === "true"}
        initialQuery={sp.q ?? ""}
        initialPage={parsePage(sp.page)}
        initialSort={sp.sort ?? "name"}
        lockedDivision={division.sanityDivision}
        pendingCategories={pending}
        products={products}
      />
    </>
  );
}
