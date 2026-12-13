"use client";

import type { MouseEvent, ReactNode } from "react";

import { useState } from "react";
import Image from "next/image";
import NextLink from "next/link";

import { ProductDrawer } from "@/components/product-drawer";
import { ProductImagePlaceholder } from "@/components/product-image-placeholder";
import { AddToRfq } from "@/components/rfq/add-to-rfq";
import { withFakeProductData } from "@/lib/dev/fake-product-data";
import { imageUrl } from "@/sanity/lib/image";
import { categoryHref, packLabel, productHref } from "@/sanity/lib/format";
import type { Division, Product, ProductCategory } from "@/sanity/lib/types";

type ProductCardProps = {
  product: Product;
  category: Pick<ProductCategory, "label" | "slug" | "image"> & {
    /** Needed for "Add to RFQ"; without it the card falls back to an enquiry link. */
    division?: Division | null;
  };
  /** Small label above the product name. Defaults to the category name. */
  eyebrow?: ReactNode;
};

export const ProductCard = ({ product: realProduct, category, eyebrow }: ProductCardProps) => {
  // TEMPORARY dev-only sample content (lib/dev/fake-product-data.ts); a no-op in production.
  const product = withFakeProductData(realProduct);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const detailHref = productHref(category.slug, product.slug);

  // A plain click opens the drawer; ctrl/cmd/shift/middle-click still follow
  // the link to the full product page, which stays a real, crawlable URL.
  const openDrawer = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setIsDrawerOpen(true);
  };
  const src = imageUrl(product.image, { width: 600, height: 360 });
  const packSizes = (product.packSizes ?? []).filter((size) => packLabel(size));
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-separator bg-surface transition-shadow duration-200 hover:shadow-md">
      {/* Image — links to the product's own detail page */}
      <NextLink
        className="relative block h-36 shrink-0 overflow-hidden bg-surface-secondary"
        href={detailHref}
        onClick={openDrawer}
      >
        {product.isOnPromotion && (
          <span className="absolute left-3 top-3 z-10 rounded-full bg-specials px-2.5 py-1 text-xs font-semibold uppercase tracking-widest text-specials-foreground">
            On Promotion
          </span>
        )}
        {src ? (
          <Image
            alt={product.image?.alt ?? product.name ?? ""}
            className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            src={src}
          />
        ) : (
          <ProductImagePlaceholder />
        )}
      </NextLink>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <NextLink
          className="mb-1.5 inline-block w-fit text-xs font-semibold uppercase tracking-wider text-accent transition-colors hover:text-accent/80"
          href={categoryHref(category.slug)}
        >
          {eyebrow ?? category.label}
        </NextLink>

        <h3 className="mb-3 font-display text-base font-bold leading-snug tracking-tight text-foreground">
          <NextLink className="underline-offset-4 hover:underline" href={detailHref} onClick={openDrawer}>
            {product.name}
          </NextLink>
        </h3>

        {/* Pack sizes only. Descriptions, grade and documents live in the product
            drawer. This block always takes the spare height, so the quote
            control sits at the same place on every card, with or without sizes. */}
        <div className="mb-3 flex-1">
          {packSizes.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-t border-separator pt-3">
              {packSizes.map((size) => (
                <span
                  key={size._key}
                  className="rounded-full border border-separator px-2.5 py-1 text-xs text-muted"
                >
                  {packLabel(size)}
                </span>
              ))}
            </div>
          )}
        </div>

        <AddToRfq categorySlug={category.slug} division={category.division} product={product} />
      </div>

      <ProductDrawer
        category={category}
        isOpen={isDrawerOpen}
        product={product}
        onOpenChange={setIsDrawerOpen}
      />
    </article>
  );
};
