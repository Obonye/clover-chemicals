"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import NextLink from "next/link";
import { Drawer, Tabs } from "@heroui/react";

import { DocumentIcon } from "@/components/icons";
import { ProductImagePlaceholder } from "@/components/product-image-placeholder";
import { AddToRfq } from "@/components/rfq/add-to-rfq";
import { imageUrl } from "@/sanity/lib/image";
import { documentDownloadHref, documentLabel, formatFileSize, packLabel, productHref } from "@/sanity/lib/format";
import type { Division, Product, ProductCategory } from "@/sanity/lib/types";

type ProductDrawerProps = {
  product: Product;
  category: Pick<ProductCategory, "label" | "slug"> & { division?: Division | null };
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Trimmed text, or null when there's nothing to show. */
const text = (value: string | null | undefined) => value?.trim() || null;

const formatRevisionDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

/**
 * A closer look at one product, opened from its card. Every section is built
 * only from what the product actually has: no description, extra pictures,
 * pack sizes, documents and so on means that block isn't drawn at all, so a
 * sparse product gets a short drawer instead of a page of empty headings.
 */
export const ProductDrawer = ({ product, category, isOpen, onOpenChange }: ProductDrawerProps) => {
  const [selected, setSelected] = useState(0);
  const [tabKey, setTabKey] = useState("");
  const tabsRef = useRef<HTMLDivElement>(null);

  const name = product.name ?? "";
  const detailHref = productHref(category.slug, product.slug);

  // Primary image first, then the gallery. Only pictures that really exist.
  const images = [product.image, ...(product.gallery ?? [])].filter((image): image is NonNullable<typeof image> =>
    Boolean(image?.asset?._ref),
  );
  const current = images[Math.min(selected, images.length - 1)];
  const mainSrc = imageUrl(current, { width: 1000 });

  const description = text(product.description);
  const packSizes = (product.packSizes ?? []).filter((size) => packLabel(size));
  const applications = (product.applications ?? []).filter((item) => text(item));
  const documents = product.documents ?? [];
  const facts = [
    { label: "Grade", value: text(product.grade) },
    { label: "Brand", value: text(product.brand) },
    { label: "CAS number", value: text(product.casNumber) },
    { label: "Formula", value: text(product.formula) },
  ].filter((fact): fact is { label: string; value: string } => fact.value !== null);

  const availability =
    product.available === null ? null : product.available ? "Available to order" : "Contact for availability";

  // Each tab exists only if it has something to show; with a single one the
  // tab bar is dropped and its content is shown plainly.
  const tabs: { id: string; label: string; count?: number; content: React.ReactNode }[] = [];

  if (description || facts.length > 0) {
    tabs.push({
      id: "overview",
      label: "Overview",
      content: (
        <div className="flex flex-col gap-5">
          {description && <p className="text-sm leading-relaxed text-foreground/80">{description}</p>}
          {facts.length > 0 && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              {facts.map((fact) => (
                <div key={fact.label} className="contents">
                  <dt className="text-muted">{fact.label}</dt>
                  <dd className="font-medium text-foreground">{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      ),
    });
  }

  if (packSizes.length > 0) {
    tabs.push({
      id: "pack-sizes",
      label: "Pack sizes",
      content: (
        <div className="flex flex-wrap gap-2">
          {packSizes.map((size) => (
            <span key={size._key} className="rounded-full border border-separator px-3 py-1.5 text-sm text-foreground">
              {packLabel(size)}
            </span>
          ))}
        </div>
      ),
    });
  }

  if (applications.length > 0) {
    tabs.push({
      id: "applications",
      label: "Applications",
      content: (
        <ul className="list-disc space-y-1 pl-5 text-sm text-foreground/80">
          {applications.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ),
    });
  }

  if (documents.length > 0) {
    tabs.push({
      id: "documents",
      label: "Documents",
      count: documents.length,
      content: (
        <ul className="flex flex-col gap-2">
          {documents.map((doc) => {
            const meta = [
              doc.revisionDate && `Revised ${formatRevisionDate(doc.revisionDate)}`,
              doc.language,
              formatFileSize(doc.size),
              "PDF",
            ].filter(Boolean);

            return (
              <li key={doc._key}>
                <a
                  className="group flex items-center gap-3 rounded-xl border border-separator px-3 py-2.5 transition-colors hover:border-accent"
                  download
                  href={documentDownloadHref(doc)}
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-lg text-accent-soft-foreground">
                    <DocumentIcon />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-foreground group-hover:text-accent">
                      {documentLabel(doc)}
                    </span>
                    <span className="block text-xs text-muted">{meta.join(" · ")}</span>
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-accent">Download</span>
                </a>
              </li>
            );
          })}
        </ul>
      ),
    });
  }

  const activeTab = tabs.some((t) => t.id === tabKey) ? tabKey : (tabs[0]?.id ?? "");

  // On a narrow screen the tab row scrolls sideways; keep the chosen tab in view.
  useEffect(() => {
    tabsRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [activeTab]);

  return (
    <Drawer>
      <Drawer.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
        <Drawer.Content placement="right">
          <Drawer.Dialog aria-label={name} className="w-full max-w-full gap-0 p-0 sm:w-[30rem]">
            <Drawer.CloseTrigger />

            <Drawer.Header className="gap-1 border-b border-separator px-6 py-5 pr-14">
              {category.label && (
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">{category.label}</p>
              )}
              <Drawer.Heading className="font-display text-xl font-extrabold leading-snug tracking-tight text-heading">
                {name}
              </Drawer.Heading>
              {(product.tag || product.isOnPromotion || availability) && (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  {product.isOnPromotion && (
                    <span className="rounded-full bg-specials px-2.5 py-1 text-xs font-semibold uppercase tracking-widest text-specials-foreground">
                      On Promotion
                    </span>
                  )}
                  {product.tag && (
                    <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold uppercase tracking-widest text-accent-soft-foreground">
                      {product.tag}
                    </span>
                  )}
                  {availability && (
                    <span
                      className={`text-xs font-semibold uppercase tracking-widest ${
                        product.available ? "text-accent" : "text-muted"
                      }`}
                    >
                      {availability}
                    </span>
                  )}
                </div>
              )}
            </Drawer.Header>

            <Drawer.Body className="m-0 flex flex-col gap-5 p-6">
              {/* Pictures: the main one, plus a strip of thumbnails when there are more */}
              <div className="flex flex-col gap-2">
                <div className="relative h-48 overflow-hidden rounded-2xl bg-surface-secondary sm:h-56">
                  {mainSrc ? (
                    <Image
                      alt={current?.alt ?? name}
                      className="object-contain object-center"
                      fill
                      sizes="(min-width: 640px) 30rem, 100vw"
                      src={mainSrc}
                    />
                  ) : (
                    <ProductImagePlaceholder size="40%" />
                  )}
                </div>

                {images.length > 1 && (
                  <ul className="flex gap-2 overflow-x-auto">
                    {images.map((image, index) => {
                      const thumb = imageUrl(image, { width: 160 });

                      return (
                        <li key={(image as { _key?: string })._key ?? `primary-${index}`} className="shrink-0">
                          <button
                            aria-current={index === selected}
                            aria-label={`Show picture ${index + 1} of ${images.length}`}
                            className={`relative block size-12 overflow-hidden rounded-lg border-2 bg-surface-secondary transition-colors ${
                              index === selected ? "border-accent" : "border-transparent hover:border-separator"
                            }`}
                            type="button"
                            onClick={() => setSelected(index)}
                          >
                            {thumb && <Image alt="" className="object-cover" fill sizes="48px" src={thumb} />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {tabs.length === 1 && tabs[0].content}

              {tabs.length > 1 && (
                <Tabs selectedKey={activeTab} onSelectionChange={(key) => setTabKey(String(key))}>
                  {/* Tabs keep their natural width and the row scrolls sideways when
                      they don't fit (HeroUI would otherwise squeeze them to equal
                      widths and wrap "Pack sizes"). */}
                  <div
                    ref={tabsRef}
                    className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    <Tabs.ListContainer>
                      <Tabs.List aria-label="Product details" className="w-max min-w-full">
                        {tabs.map((tab) => (
                          <Tabs.Tab
                            key={tab.id}
                            className="w-auto flex-1 shrink-0 whitespace-nowrap px-3.5"
                            id={tab.id}
                          >
                            {tab.label}
                            {tab.count ? (
                              <span className="ml-1.5 rounded-full bg-default px-1.5 text-xs tabular-nums text-muted">
                                {tab.count}
                              </span>
                            ) : null}
                            <Tabs.Indicator />
                          </Tabs.Tab>
                        ))}
                      </Tabs.List>
                    </Tabs.ListContainer>
                  </div>
                  {tabs.map((tab) => (
                    <Tabs.Panel key={tab.id} className="pt-4" id={tab.id}>
                      {tab.content}
                    </Tabs.Panel>
                  ))}
                </Tabs>
              )}
            </Drawer.Body>

            <Drawer.Footer className="flex-col items-stretch gap-3 border-t border-separator px-6 py-4">
              <AddToRfq categorySlug={category.slug} division={category.division} product={product} size="lg" />
              <NextLink
                className="w-fit self-center text-sm text-muted underline-offset-2 hover:text-foreground hover:underline"
                href={detailHref}
                onClick={() => onOpenChange(false)}
              >
                View the full product page
              </NextLink>
            </Drawer.Footer>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  );
};
