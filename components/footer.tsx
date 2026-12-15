"use client";

import NextLink from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

import { branchesInDisplayOrder } from "@/config/branches";
import { useCatalogEnabled } from "@/components/catalog-state";
import { divisions, getDivision } from "@/config/divisions";
import { siteConfig } from "@/config/site";
import { browsable } from "@/lib/catalog/rules";
import { categoryHref } from "@/sanity/lib/format";
import type { ProductCategory } from "@/sanity/lib/types";

const companyLinks = [
  { label: "About Us",   href: "/about"     },
  { label: "Brands",     href: "/brands"    },
  { label: "Contact Us", href: "/contact"   },
  { label: "Locations",  href: "/locations" },
];

type FooterProps = {
  /** Live Sanity categories — same list app/layout.tsx already fetched for
   *  the navbar, filtered here to whichever division the footer is on. */
  categories: ProductCategory[];
};

export const Footer = ({ categories }: FooterProps) => {
  // Same source as the navbar and DivisionThemeScope: the URL's own route
  // segment, so the footer never disagrees with the page it's attached to.
  const segment = useSelectedLayoutSegment();
  const division = segment ? getDivision(segment) : undefined;
  // No product links while the catalogue is off (CI-72).
  const catalogEnabled = useCatalogEnabled();

  // On a division page, only that division's categories. On a shared page,
  // every category, since there's no single division to scope to.
  const footerCategories = division
    ? categories.filter((cat) => cat.division === division.sanityDivision && browsable(catalogEnabled, cat))
    : categories.filter((cat) => browsable(catalogEnabled, cat));
  const productsHref = division ? `/${division.slug}/products` : "/chemical/products";

  return (
    <footer className="relative overflow-hidden bg-background">
      {/* Clover watermark, bled off the right edge */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-[8%] w-[55%] opacity-[0.07]"
        style={{
          backgroundImage: "url('/clover-logo.svg')",
          backgroundPosition: "right center",
          backgroundRepeat: "no-repeat",
          backgroundSize: "contain",
        }}
      />

      {/* Main grid */}
      <div className="relative z-10 mx-auto max-w-[1280px] px-6 pb-12 pt-16 lg:px-12">
        <div className={`grid grid-cols-1 gap-12 sm:grid-cols-2 ${
          catalogEnabled ? "lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]" : "lg:grid-cols-[1.6fr_1fr_1fr_1fr]"
        }`}>

          {/* Brand column */}
          <div>
            <NextLink className="group mb-5 flex items-center gap-2.5" href="/">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={siteConfig.name}
                className="h-9 w-9 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:rotate-[8deg] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:rotate-0"
                src="/clover-logo.svg"
              />
              <div className="flex flex-col leading-none">
                <span className="text-sm font-bold tracking-tight text-foreground">
                  CLOVER INDUSTRIES
                </span>
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted">
                  {division ? division.shortName : "Lift as you rise"}
                </span>
              </div>
            </NextLink>
            <p className="mb-6 text-sm leading-relaxed text-muted" style={{ maxWidth: "32ch" }}>
              One-stop solution provider for your chemical, hygiene, medical
              and life science needs since {siteConfig.foundedYear}.
            </p>
            <p className="text-xs uppercase tracking-[0.2em] text-muted">
              Est. {siteConfig.foundedYear}
            </p>
          </div>

          {/* Divisions column */}
          <div>
            <p className="mb-5 text-xs font-semibold uppercase tracking-widest text-muted">
              Divisions
            </p>
            <ul className="flex flex-col gap-3">
              {divisions.map((d) => (
                <li key={d.slug}>
                  <NextLink
                    className="text-sm text-muted transition-colors duration-150 hover:text-foreground link-draw"
                    href={`/${d.slug}`}
                  >
                    {d.name}
                  </NextLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Products column */}
          {catalogEnabled && (
          <div>
            <p className="mb-5 text-xs font-semibold uppercase tracking-widest text-muted">
              Products
            </p>
            <ul className="flex flex-col gap-3">
              {footerCategories.map((cat) => (
                <li key={cat._id}>
                  <NextLink
                    className="text-sm text-muted transition-colors duration-150 hover:text-foreground link-draw"
                    href={categoryHref(cat.slug)}
                  >
                    {cat.label}
                  </NextLink>
                </li>
              ))}
              <li>
                <NextLink
                  className="text-sm font-semibold text-accent transition-colors duration-150 hover:text-accent/80"
                  href={productsHref}
                >
                  View all <span aria-hidden="true" className="arrow-nudge">→</span>
                </NextLink>
              </li>
            </ul>
          </div>
          )}

          {/* Company column */}
          <div>
            <p className="mb-5 text-xs font-semibold uppercase tracking-widest text-muted">
              Company
            </p>
            <ul className="flex flex-col gap-3">
              {companyLinks.map((link) => (
                <li key={link.href}>
                  <NextLink
                    className="text-sm text-muted transition-colors duration-150 hover:text-foreground link-draw"
                    href={link.href}
                  >
                    {link.label}
                  </NextLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Locations column */}
          <div>
            <p className="mb-5 text-xs font-semibold uppercase tracking-widest text-muted">
              Locations
            </p>
            <ul className="flex flex-col gap-4">
              {branchesInDisplayOrder.map((branch) => (
                <li key={branch.slug}>
                  <NextLink
                    className="mb-1 block w-fit text-sm font-semibold text-foreground transition-colors duration-150 hover:text-accent link-draw"
                    href={`/locations#${branch.slug}`}
                  >
                    {branch.name}
                  </NextLink>
                  <p className="text-sm leading-relaxed text-muted">{branch.address}</p>
                </li>
              ))}
            </ul>
          </div>

        </div>
      </div>

      {/* Bottom bar */}
      <div className="relative z-10 border-t border-separator">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center lg:px-12">
          <p className="text-xs text-muted">
            © {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
          </p>
          <a
            className="text-xs text-muted transition-colors duration-150 hover:text-foreground link-draw"
            href={`mailto:${siteConfig.contact.email}`}
          >
            {siteConfig.contact.email}
          </a>
          {/* Privacy Policy / Terms of Use dropped: neither route exists yet
              (see CI-6). Add them back here once those pages ship. */}
        </div>
      </div>
    </footer>
  );
};
