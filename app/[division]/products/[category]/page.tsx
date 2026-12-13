import type { Metadata } from "next";

import { notFound, redirect } from "next/navigation";
import Image from "next/image";
import NextLink from "next/link";
import { stegaClean } from "next-sanity";

import { BodyTheme } from "@/components/body-theme";
import { CategoryProductGrid } from "@/components/category-product-grid";
import { divisionCssVars, getDivisionBySanityValue } from "@/config/divisions";
import { topLevel } from "@/lib/catalog/rules";
import { getCatalog } from "@/lib/catalog/visibility";
import { loadCatalogQuery, loadQuery } from "@/sanity/lib/fetch";
import {
  CATEGORIES_QUERY,
  CATEGORY_QUERY,
  CATEGORY_SLUGS_QUERY,
} from "@/sanity/lib/queries";
import { imageUrl } from "@/sanity/lib/image";
import type { CategoryWithProducts, ProductCategory } from "@/sanity/lib/types";

type Props = {
  params: Promise<{ division: string; category: string }>;
};

export async function generateStaticParams() {
  const slugs = await loadQuery<{ slug: string | null }[]>(CATEGORY_SLUGS_QUERY, {
    perspective: "published",
    stega: false,
  });

  return slugs
    .map((c) => c.slug)
    .filter((slug): slug is string => Boolean(slug))
    .map((category) => ({ category }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { division: divisionSlug, category } = await params;
  const data = await loadCatalogQuery<CategoryWithProducts | null>(CATEGORY_QUERY, {
    params: { slug: category },
    stega: false,
  });

  if (!data) return {};

  return {
    title: data.label ?? "Products",
    description: data.description ?? undefined,
    // The canonical, unfiltered landing page for this category — distinct
    // from /products?category=<slug>, the same listing pre-filtered from
    // the unified catalogue, which points its own canonical back here.
    alternates: {
      canonical: `/${divisionSlug}/products/${category}`,
    },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { division: divisionSlug, category } = await params;

  const [active, allCategories] = await Promise.all([
    loadCatalogQuery<CategoryWithProducts | null>(CATEGORY_QUERY, {
      params: { slug: category },
    }),
    loadCatalogQuery<ProductCategory[]>(CATEGORIES_QUERY),
  ]);

  if (!active) notFound();

  // Hidden or not-yet-ready ranges go to the products page filtered to them,
  // which offers to add the range to a quote (Medical: its enquiry form). A
  // temporary (307) redirect, so nothing caches it for after launch (CI-71).
  const catalog = await getCatalog();

  if (!catalog.isBrowsable(active)) redirect(catalog.hrefFor(active));

  // A category lives under its own division's URL; a link naming the other
  // one (or an old /products/<category> link) is sent to the right place.
  const ownDivision = active.division ? getDivisionBySanityValue(active.division) : undefined;

  if (ownDivision && ownDivision.slug !== divisionSlug) {
    redirect(`/${ownDivision.slug}/products/${category}`);
  }

  const base = `/${divisionSlug}/products`;

  const cat = active;
  // Tabs stay within this category's division, so switching tabs never
  // jumps between Chemical and Medical (and their colours) mid-browse.
  const categories = topLevel(allCategories).filter(
    (tab) => catalog.isBrowsable(tab) && tab.division === cat.division,
  );
  // A subcategory keeps its parent's tab highlighted, and offers its siblings.
  const parentSlug = cat.parentSlug ? stegaClean(cat.parentSlug) : null;
  const activeTab = parentSlug ?? category;
  const subcategories: ProductCategory[] = parentSlug
    ? allCategories.filter((c) => c.parentSlug && stegaClean(c.parentSlug) === parentSlug)
    : (cat.children ?? []);
  const heroSrc = imageUrl(cat.image, { width: 1920, height: 900 });

  // Same division theming as the product detail page, so moving between a
  // category and its products doesn't change colours.
  const division = cat.division ? getDivisionBySanityValue(cat.division) : undefined;
  const themeVars = divisionCssVars(division?.theme);

  return (
    <div style={themeVars}>
      {division?.theme && <BodyTheme vars={themeVars} />}
      {/* Category hero */}
      <section className="relative -mt-[var(--navbar-h)] flex min-h-[40vh] items-end overflow-hidden">
        {heroSrc && (
          <Image
            alt={cat.image?.alt ?? cat.label ?? ""}
            className="object-cover object-center"
            fill
            priority
            sizes="100vw"
            src={heroSrc}
          />
        )}
        <div className="absolute inset-0 bg-black/60" />
        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-6 pb-12 pt-[var(--header-h)] lg:px-12">
          <NextLink
            className="mb-6 inline-flex items-center gap-2 text-xs uppercase tracking-widest text-white/50 transition-colors hover:text-white/80"
            href={parentSlug ? `${base}/${parentSlug}` : base}
          >
            ← {parentSlug ? (cat.parentLabel ?? "Back") : "All Products"}
          </NextLink>
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-accent">
            Product Range
          </p>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-white">
            {cat.label}
          </h1>
          <p className="mt-3 text-base text-white/70" style={{ maxWidth: "52ch" }}>
            {cat.description}
          </p>
        </div>
      </section>

      {/* Category filter tabs */}
      <div className="sticky top-[var(--header-h)] z-30 border-b border-separator bg-background/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1280px] px-6 lg:px-12">
          <nav className="flex overflow-x-auto">
            {categories.map((tab) => {
              const isActive = stegaClean(tab.slug ?? "") === activeTab;

              return (
                <NextLink
                  key={tab._id}
                  className={`shrink-0 border-b-2 px-4 py-4 text-sm font-medium uppercase tracking-wider transition-colors ${
                    isActive
                      ? "border-accent text-accent"
                      : "border-transparent text-muted hover:text-foreground"
                  }`}
                  href={`${base}/${stegaClean(tab.slug ?? "")}`}
                >
                  {tab.label}
                </NextLink>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Subcategories: "All" for the parent, then each child. */}
      {subcategories.length > 0 && (
        <div className="border-b border-separator bg-surface">
          <div className="mx-auto max-w-[1280px] px-6 lg:px-12">
            <nav aria-label="Subcategories" className="flex gap-2 overflow-x-auto py-3">
              {[
                ...(parentSlug
                  ? [{ _id: "all", label: `All ${cat.parentLabel ?? ""}`.trim(), href: `${base}/${parentSlug}`, current: false }]
                  : [{ _id: "all", label: "All", href: `${base}/${category}`, current: true }]),
                ...subcategories.map((sub) => ({
                  _id: sub._id,
                  label: sub.label,
                  href: catalog.hrefFor(sub),
                  current: stegaClean(sub.slug ?? "") === category,
                })),
              ].map((chip) => (
                <NextLink
                  key={chip._id}
                  aria-current={chip.current ? "page" : undefined}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                    chip.current
                      ? "bg-accent text-accent-foreground"
                      : "bg-default text-muted hover:text-foreground"
                  }`}
                  href={chip.href}
                >
                  {chip.label}
                </NextLink>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Product grid */}
      <section className="bg-background py-16">
        <div className="mx-auto max-w-[1280px] px-6 lg:px-12">
          <CategoryProductGrid
            category={{ label: cat.label, slug: cat.slug, image: cat.image, division: cat.division }}
            products={cat.products}
          />
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-separator bg-surface py-16">
        <div className="mx-auto max-w-[1280px] px-6 lg:px-12">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="mb-1 font-display text-xl font-extrabold tracking-tight text-foreground">
                Need something specific?
              </h2>
              <p className="text-sm text-muted">
                We source on request. Speak to our team about custom
                grades, pack sizes, and specialist procurement.
              </p>
            </div>
            <NextLink
              className="shrink-0 rounded-lg bg-accent px-6 py-3 text-sm font-semibold uppercase tracking-wide text-accent-foreground transition-colors press hover:bg-accent/90"
              href="/contact"
            >
              Contact Us
            </NextLink>
          </div>
        </div>
      </section>
    </div>
  );
}
