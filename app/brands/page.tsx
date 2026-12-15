import type { Metadata } from "next";

import Image from "next/image";
import NextLink from "next/link";

import { JsonLd } from "@/components/json-ld";
import { eyebrow } from "@/components/primitives";
import { brandIsIndexable, fitTitle } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/structured-data";
import { loadCatalogQuery } from "@/sanity/lib/fetch";
import { imageUrl } from "@/sanity/lib/image";
import { BRANDS_QUERY } from "@/sanity/lib/queries";
import type { Brand } from "@/sanity/lib/types";

const DESCRIPTION =
  "Brands Clover Industries supplies in Botswana, from cleaning and hygiene chemicals to laboratory and medical equipment. Request a quote.";

export const metadata: Metadata = {
  title: { absolute: fitTitle("Brands We Supply in Botswana") },
  description: DESCRIPTION,
  alternates: { canonical: "/brands" },
};

export default async function BrandsPage() {
  const brands = (await loadCatalogQuery<Brand[]>(BRANDS_QUERY)).filter((brand) => brand.name && brand.slug);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Brands" }])} />

      <section className="bg-background">
        <div className="mx-auto max-w-[1100px] px-6 pt-[calc(var(--header-h)+2rem)] pb-16 lg:px-12">
          <p className={eyebrow()}>Our partners</p>
          <h1 className="mb-4 text-balance font-display text-4xl font-extrabold tracking-tight text-foreground lg:text-5xl">
            Brands we supply in Botswana
          </h1>
          <p className="max-w-[60ch] text-lg leading-relaxed text-muted">
            Clover supplies these brands to industry, healthcare, agriculture and the laboratory, from Gaborone and
            Francistown.
          </p>

          <ul className="mt-10 border-t border-foreground">
            {brands.map((brand) => {
              const logo = imageUrl(brand.logo, { width: 200 });

              return (
                <li key={brand._id} className="border-b border-separator">
                  <NextLink className="flex items-center gap-5 py-4 hover:text-accent" href={`/brands/${brand.slug}`}>
                    <span className="relative flex h-12 w-24 shrink-0 items-center">
                      {logo ? (
                        <Image alt="" className="max-h-12 w-auto object-contain object-left" height={48} src={logo} width={96} />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-foreground underline-offset-4">{brand.name}</span>
                      {(brand.description || brand.about) && brandIsIndexable(brand) && (
                        <span className="line-clamp-1 text-sm text-muted">{brand.description || brand.about}</span>
                      )}
                    </span>
                  </NextLink>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
