import type { Metadata } from "next";

import { notFound } from "next/navigation";
import Image from "next/image";
import NextLink from "next/link";
import { stegaClean } from "next-sanity";

import { BrandProductList } from "@/components/brands/brand-product-list";
import { JsonLd } from "@/components/json-ld";
import { branchesInDisplayOrder } from "@/config/branches";
import { SITE_URL } from "@/config/site";
import { withFakeBrand } from "@/lib/dev/fake-brand-data";
import { listingBaseFor } from "@/lib/catalog/rules";
import { getCatalog } from "@/lib/catalog/visibility";
import { brandSeo } from "@/lib/seo";
import { toMetadata } from "@/lib/seo-metadata";
import { brandJsonLd, breadcrumbJsonLd } from "@/lib/structured-data";
import { loadCatalogQuery, loadQuery } from "@/sanity/lib/fetch";
import { imageUrl } from "@/sanity/lib/image";
import { BRAND_QUERY, BRAND_SLUGS_QUERY, BRANDS_QUERY } from "@/sanity/lib/queries";
import type { Brand, BrandWithProducts, ProductCategory } from "@/sanity/lib/types";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const slugs = await loadQuery<{ slug: string | null }[]>(BRAND_SLUGS_QUERY, {
    perspective: "published",
    stega: false,
  });

  return slugs.flatMap((row) => (row.slug ? [{ slug: row.slug }] : []));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const brand = await loadCatalogQuery<BrandWithProducts | null>(BRAND_QUERY, {
    params: { slug },
    stega: false,
  });

  if (!brand) return {};

  return toMetadata(brandSeo(brand), {
    canonical: `/brands/${slug}`,
    image: imageUrl(brand.seo?.image ?? brand.heroImage ?? null, { width: 1200, height: 630 }),
  });
}

const Section = ({ label, children, id }: { label: string; children: React.ReactNode; id?: string }) => (
  <section className="grid scroll-mt-[var(--header-h)] gap-3 border-b border-separator py-9 md:grid-cols-[180px_1fr] md:gap-12" id={id}>
    <h2 className="pt-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-muted">{label}</h2>
    <div className="min-w-0 max-w-[68ch]">{children}</div>
  </section>
);

const inlineLink = "font-semibold text-foreground underline underline-offset-4 hover:text-accent";

export default async function BrandPage({ params }: Props) {
  const { slug } = await params;

  const [loadedBrand, allBrands, catalog] = await Promise.all([
    loadCatalogQuery<BrandWithProducts | null>(BRAND_QUERY, { params: { slug } }),
    loadCatalogQuery<Brand[]>(BRANDS_QUERY),
    getCatalog(),
  ]);

  if (!loadedBrand?.name) notFound();

  // TEMPORARY dev-only sample content (lib/dev/fake-brand-data.ts); a no-op in production.
  const brand = await withFakeBrand(loadedBrand);

  const name = stegaClean(loadedBrand.name);
  const path = `/brands/${slug}`;
  const seo = brandSeo({ ...brand, name });
  const logoSrc = imageUrl(brand.logo, { width: 320 });
  const heroSrc = imageUrl(brand.heroImage, { width: 1600, height: 610 });

  // Ranges: the categories this brand's products sit in, each once.
  const ranges = new Map<string, ProductCategory>();

  for (const product of brand.products) {
    if (product.category?.slug && !ranges.has(product.category.slug)) ranges.set(product.category.slug, product.category);
  }

  const rangeList = Array.from(ranges.values()).sort((a, b) => (a.label ?? "").localeCompare(b.label ?? ""));

  // Product names only appear when the catalogue is on AND their category is
  // marked ready. Otherwise the page shows ranges that lead to a quote request.
  const visibleProducts = brand.products.filter((product) => catalog.isBrowsable(product.category) && product.slug);

  // A range opens the products page with this range and this brand ticked,
  // not the range's own page. While the range isn't browsable it keeps going
  // to the quote panel (or the quote form for Medical).
  const rangeLink = (range: ProductCategory) =>
    catalog.isBrowsable(range)
      ? `${listingBaseFor(range.division)}?category=${encodeURIComponent(range.slug ?? "")}&brand=${encodeURIComponent(slug)}`
      : catalog.hrefFor(range);

  const aboutParagraphs = (brand.about ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const lead =
    brand.description?.trim() ||
    `Clover supplies ${name} products to businesses across Botswana, from Gaborone and Francistown.`;
  const otherBrands = allBrands.filter((other) => other.slug && other.slug !== slug && other.name);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Brands", path: "/brands" }, { name }]),
          brandJsonLd({
            name,
            path,
            description: seo.description,
            logoUrl: imageUrl(brand.logo, { width: 600 }),
            website: brand.website,
          }),
        ]}
      />

      <div className="bg-background">
        <div className="mx-auto max-w-[1100px] px-6 pt-[calc(var(--header-h)+2rem)] pb-16 lg:px-12">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted">
            <NextLink className="hover:text-foreground" href="/brands">
              Brands
            </NextLink>
            <span aria-hidden="true">/</span>
            <span className="text-foreground">{name}</span>
          </nav>

          <header className="mt-6">
            <div className="flex flex-col items-start gap-5">
              {logoSrc && (
                <Image
                  alt={brand.logo?.alt ?? `${name} logo`}
                  className="h-auto max-h-24 w-auto max-w-40 object-contain object-left"
                  height={96}
                  src={logoSrc}
                  width={160}
                />
              )}
              <h1 className="min-w-0 text-balance font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground lg:text-5xl">
                {name} products in Botswana
              </h1>
            </div>
            <p className="mt-6 max-w-[60ch] text-xl leading-relaxed text-foreground">{lead}</p>
            <p className="mt-5 text-base">
              <NextLink className={inlineLink} href="/rfq">
                Request a quote
              </NextLink>
              {rangeList.length > 0 && (
                <>
                  <span aria-hidden="true" className="mx-3 text-muted">
                    /
                  </span>
                  <a className={inlineLink} href="#ranges">
                    See the ranges
                  </a>
                </>
              )}
            </p>
          </header>

          {heroSrc && (
            <div className="relative mt-10 aspect-[21/8] overflow-hidden rounded-2xl bg-surface-secondary">
              <Image
                alt={brand.heroImage?.alt ?? ""}
                className="object-cover"
                fill
                sizes="(min-width: 1100px) 1052px, 100vw"
                src={heroSrc}
              />
            </div>
          )}

          <div className="mt-10 border-t border-separator">
            {aboutParagraphs.length > 0 && (
              <Section label="About">
                <div className="flex flex-col gap-4 leading-relaxed text-foreground">
                  {aboutParagraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </Section>
            )}

            {rangeList.length > 0 && (
              <Section id="ranges" label="Ranges">
                <ul className="flex flex-col gap-1.5 font-semibold">
                  {rangeList.map((range) => (
                    <li key={range.slug}>
                      <NextLink className="text-foreground underline underline-offset-4 hover:text-accent" href={rangeLink(range)}>
                        {range.label}
                      </NextLink>
                    </li>
                  ))}
                </ul>
                <p className="mt-3.5 text-sm text-muted">
                  {visibleProducts.length > 0
                    ? "Each range opens its product list."
                    : "Each range opens a quote request for that range."}
                </p>
              </Section>
            )}

            <Section label="Products">
              {visibleProducts.length > 0 ? (
                <BrandProductList
                  products={visibleProducts}
                  viewAllHref={`${listingBaseFor(visibleProducts[0]?.category?.division)}?brand=${encodeURIComponent(slug)}`}
                />
              ) : (
                <>
                  <p className="mb-3 leading-relaxed">
                    <strong>Product list coming soon.</strong> While the online catalogue is being finished, product
                    names are not shown. Ask us for the {name} range and pricing.
                  </p>
                  <NextLink className={inlineLink} href="/rfq">
                    Request a quote
                  </NextLink>
                </>
              )}
            </Section>

            <Section label="Where to buy">
              <div className="flex flex-col gap-2">
                {branchesInDisplayOrder.map((branch) => (
                  <p key={branch.slug}>
                    <NextLink className="font-semibold text-foreground hover:text-accent" href={`/locations/${branch.slug}`}>
                      {branch.name}.
                    </NextLink>{" "}
                    {branch.address.replace(/, Botswana$/, "")}.
                  </p>
                ))}
              </div>
            </Section>

            {otherBrands.length > 0 && (
              <Section label="Other brands">
                <p className="font-semibold">
                  {otherBrands.map((other, index) => (
                    <span key={other._id}>
                      {index > 0 && (
                        <span aria-hidden="true" className="mx-2.5 text-muted">
                          /
                        </span>
                      )}
                      <NextLink className="text-foreground underline underline-offset-4 hover:text-accent" href={`/brands/${other.slug}`}>
                        {other.name}
                      </NextLink>
                    </span>
                  ))}
                </p>
              </Section>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
