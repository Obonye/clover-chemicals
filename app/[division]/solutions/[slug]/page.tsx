import type { Metadata } from "next";

import { notFound } from "next/navigation";
import NextLink from "next/link";
import { stegaClean } from "next-sanity";

import { BodyTheme } from "@/components/body-theme";
import { JsonLd } from "@/components/json-ld";
import { SolutionBody } from "@/components/solutions/solution-body";
import { divisionCssVars, getDivisionBySanityValue } from "@/config/divisions";
import { withFakeSolution } from "@/lib/dev/fake-solution-data";
import { getCatalog } from "@/lib/catalog/visibility";
import { solutionSeo } from "@/lib/seo";
import { toMetadata } from "@/lib/seo-metadata";
import { solutionDivisionSlug } from "@/lib/solutions/sitemap-paths";
import { breadcrumbJsonLd } from "@/lib/structured-data";
import { loadCatalogQuery, loadQuery } from "@/sanity/lib/fetch";
import { imageUrl } from "@/sanity/lib/image";
import { SOLUTION_QUERY, SOLUTIONS_QUERY } from "@/sanity/lib/queries";
import type { SolutionPage } from "@/sanity/lib/types";

type Props = { params: Promise<{ division: string; slug: string }> };

export async function generateStaticParams() {
  const pages = await loadQuery<{ slug: string | null; division: string | null }[]>(SOLUTIONS_QUERY, {
    perspective: "published",
    stega: false,
  });

  return pages.flatMap((page) =>
    page.slug ? [{ division: solutionDivisionSlug(page.division), slug: page.slug }] : [],
  );
}

/** The page, or null when it doesn't exist, isn't approved, or sits in another division. */
async function loadSolution(divisionSlug: string, slug: string, stega?: false): Promise<SolutionPage | null> {
  const page = await loadCatalogQuery<SolutionPage | null>(SOLUTION_QUERY, { params: { slug }, stega });

  if (!page || solutionDivisionSlug(stegaClean(page.division)) !== divisionSlug) return null;

  return page;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { division, slug } = await params;
  const page = await loadSolution(division, slug, false);

  if (!page) return {};

  return toMetadata(solutionSeo(page), {
    canonical: `/${division}/solutions/${slug}`,
    image: imageUrl(page.seo?.image ?? null, { width: 1200, height: 630 }),
  });
}

const Section = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <section className="grid gap-3 border-t border-separator py-9 md:grid-cols-[180px_1fr] md:gap-12">
    <h2 className="pt-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-muted">{label}</h2>
    <div className="min-w-0 max-w-[68ch]">{children}</div>
  </section>
);

const link = "text-foreground underline underline-offset-4 hover:text-accent";

export default async function SolutionPageRoute({ params }: Props) {
  const { division: divisionSlug, slug } = await params;
  // TEMPORARY dev-only sample page (lib/dev/fake-solution-data.ts); a no-op in production.
  const page = withFakeSolution(await loadSolution(divisionSlug, slug), divisionSlug, slug);

  if (!page?.title) notFound();

  const catalog = await getCatalog();
  const division = page.division ? getDivisionBySanityValue(stegaClean(page.division)) : undefined;
  const themeVars = divisionCssVars(division?.theme);
  const title = stegaClean(page.title);
  const brands = page.brands ?? [];
  const categories = page.categories ?? [];
  const cta = page.ctaLabel?.trim() || "Request a quote";

  return (
    <div style={themeVars}>
      {division?.theme && <BodyTheme vars={themeVars} />}
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: division?.name ?? "Clover", path: `/${divisionSlug}` },
          { name: title },
        ])}
      />

      <div className="bg-background">
        <div className="mx-auto max-w-[1100px] px-6 pt-8 pb-16 lg:px-12">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted">
            <NextLink className="hover:text-foreground" href={`/${divisionSlug}`}>
              {division?.name ?? "Clover"}
            </NextLink>
            <span aria-hidden="true">/</span>
            <span className="text-foreground">{title}</span>
          </nav>

          <header className="mt-6">
            <h1 className="max-w-[20ch] text-balance font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground lg:text-5xl">
              {title}
            </h1>
            {page.intro && <p className="mt-6 max-w-[60ch] text-xl leading-relaxed text-foreground">{page.intro}</p>}
            <p className="mt-5">
              <NextLink className="font-semibold text-accent underline underline-offset-4" href="/rfq">
                {cta}
              </NextLink>
            </p>
          </header>

          {page.body && page.body.length > 0 && (
            <div className="mt-10 max-w-[68ch] border-t border-separator pt-9">
              <SolutionBody value={page.body} />
            </div>
          )}

          {(brands.length > 0 || categories.length > 0) && (
            <div className="mt-10">
              <Section label="Supplied by">
                {brands.length > 0 && (
                  <p className="mb-2.5 font-semibold">
                    {brands.map((brand, index) => (
                      <span key={brand._id}>
                        {index > 0 && (
                          <span aria-hidden="true" className="mx-2.5 text-muted">
                            /
                          </span>
                        )}
                        <NextLink className={link} href={`/brands/${brand.slug}`}>
                          {brand.name}
                        </NextLink>
                      </span>
                    ))}
                  </p>
                )}
                {categories.length > 0 && (
                  <p className="font-semibold">
                    {categories.map((category, index) => (
                      <span key={category._id}>
                        {index > 0 && (
                          <span aria-hidden="true" className="mx-2.5 text-muted">
                            /
                          </span>
                        )}
                        <NextLink className={link} href={catalog.hrefFor(category)}>
                          {category.label}
                        </NextLink>
                      </span>
                    ))}
                  </p>
                )}
              </Section>
            </div>
          )}

          <div className="flex flex-wrap items-baseline justify-between gap-x-12 gap-y-3 border-t border-foreground pt-9">
            <p className="max-w-[46ch] text-xl leading-snug text-foreground">
              <strong>Talk to our team.</strong> Our Gaborone and Francistown branches serve customers across Botswana.
            </p>
            <NextLink className="font-semibold text-accent underline underline-offset-4" href="/rfq">
              Request a quote
            </NextLink>
          </div>
        </div>
      </div>
    </div>
  );
}
