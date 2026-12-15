import type { Metadata } from "next";

import { notFound } from "next/navigation";
import NextLink from "next/link";

import { JsonLd } from "@/components/json-ld";
import { branches, getBranch, mapUrl } from "@/config/branches";
import { divisions } from "@/config/divisions";
import { siteConfig } from "@/config/site";
import { fitTitle } from "@/lib/seo";
import { branchesJsonLd, breadcrumbJsonLd } from "@/lib/structured-data";

type Props = { params: Promise<{ branch: string }> };

/** "Plot 1277, Old Lobatse Road, Gaborone, Botswana" -> "Gaborone". */
const cityOf = (address: string): string => {
  const parts = address.split(",").map((part) => part.trim());

  return parts[parts.length - 2] ?? parts[0];
};

export function generateStaticParams() {
  return branches.map((branch) => ({ branch: branch.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const branch = getBranch((await params).branch);

  if (!branch) return {};

  const city = cityOf(branch.address);
  const title = fitTitle(`Chemicals and Medical Supplies in ${city}`);
  const description = `Visit Clover Industries in ${city}, Botswana: ${branch.address.replace(/, Botswana$/, "")}. Chemical, laboratory and medical supplies. ${siteConfig.contact.hours}.`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/locations/${branch.slug}` },
    openGraph: { title, description, url: `/locations/${branch.slug}`, type: "website" },
  };
}

const Section = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <section className="grid gap-3 border-b border-separator py-9 md:grid-cols-[180px_1fr] md:gap-12">
    <h2 className="pt-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-muted">{label}</h2>
    <div className="min-w-0 max-w-[68ch]">{children}</div>
  </section>
);

const inlineLink = "font-semibold text-foreground underline underline-offset-4 hover:text-accent";

export default async function BranchPage({ params }: Props) {
  const branch = getBranch((await params).branch);

  if (!branch) notFound();

  const city = cityOf(branch.address);
  const served = divisions.filter((division) => branch.divisions.includes(division.slug));
  const { contact } = siteConfig;

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Locations", path: "/locations" },
            { name: branch.name },
          ]),
          branchesJsonLd([branch]),
        ]}
      />

      <div className="bg-background">
        <div className="mx-auto max-w-[1100px] px-6 pt-[calc(var(--header-h)+2rem)] pb-16 lg:px-12">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted">
            <NextLink className="hover:text-foreground" href="/locations">
              Locations
            </NextLink>
            <span aria-hidden="true">/</span>
            <span className="text-foreground">{city}</span>
          </nav>

          <header className="mt-6">
            <h1 className="text-balance font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground lg:text-5xl">
              Chemicals and medical supplies in {city}
            </h1>
            <p className="mt-6 max-w-[60ch] text-xl leading-relaxed text-foreground">
              Clover Industries serves customers in {city} from {branch.isHeadOffice ? "our head office" : "our branch"} at{" "}
              {branch.address.replace(/, Botswana$/, "")}.
            </p>
            <p className="mt-5">
              <a className={inlineLink} href={mapUrl(branch.address)} rel="noopener noreferrer" target="_blank">
                Get directions
              </a>
              <span aria-hidden="true" className="mx-3 text-muted">
                /
              </span>
              <NextLink className={inlineLink} href="/rfq">
                Request a quote
              </NextLink>
            </p>
          </header>

          <div className="mt-10 border-t border-separator">
            <Section label="Visit us">
              <address className="flex flex-col gap-1 not-italic">
                <p className="font-semibold">{branch.name}</p>
                <p>{branch.address}</p>
                <p className="text-muted">{contact.hours}</p>
              </address>
            </Section>

            <Section label="Contact">
              <p className="flex flex-col gap-1">
                <a className={inlineLink} href={`tel:${contact.phone.replace(/\s/g, "")}`}>
                  {contact.phone}
                </a>
                <a className={inlineLink} href={`mailto:${contact.email}`}>
                  {contact.email}
                </a>
              </p>
            </Section>

            {served.length > 0 && (
              <Section label="What we supply">
                <p className="font-semibold">
                  {served.map((division, index) => (
                    <span key={division.slug}>
                      {index > 0 && (
                        <span aria-hidden="true" className="mx-2.5 text-muted">
                          /
                        </span>
                      )}
                      <NextLink className="text-foreground underline underline-offset-4 hover:text-accent" href={`/${division.slug}`}>
                        {division.name}
                      </NextLink>
                    </span>
                  ))}
                </p>
                <p className="mt-3 text-muted">
                  See the <NextLink className="underline underline-offset-4 hover:text-foreground" href="/brands">brands we supply</NextLink>.
                </p>
              </Section>
            )}

            <Section label="Other branch">
              <p className="font-semibold">
                {branches
                  .filter((other) => other.slug !== branch.slug)
                  .map((other) => (
                    <NextLink key={other.slug} className="text-foreground underline underline-offset-4 hover:text-accent" href={`/locations/${other.slug}`}>
                      {other.name}
                    </NextLink>
                  ))}
              </p>
            </Section>
          </div>
        </div>
      </div>
    </>
  );
}
