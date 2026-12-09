import type { ReactNode } from "react";

import Image from "next/image";
import NextLink from "next/link";

import { ProductImagePlaceholder } from "@/components/product-image-placeholder";
import { AddToRfq } from "@/components/rfq/add-to-rfq";
import { imageUrl } from "@/sanity/lib/image";
import {
  categoryHref,
  documentDownloadHref,
  documentType,
  packLabel,
  productHref,
} from "@/sanity/lib/format";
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

export const ProductCard = ({ product, category, eyebrow }: ProductCardProps) => {
  const detailHref = productHref(category.slug, product.slug);
  const src = imageUrl(product.image, { width: 600, height: 360 });
  const packSizes = (product.packSizes ?? []).filter((size) => packLabel(size));
  // The one document buyers most often need before quoting: the SDS, else
  // the spec sheet. Nothing is shown when neither has been uploaded.
  const documents = product.documents ?? [];
  const quickDoc =
    documents.find((doc) => documentType(doc) === "sds") ??
    documents.find((doc) => documentType(doc) === "spec-sheet");

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-separator bg-surface transition-shadow duration-200 hover:shadow-md">
      {/* Image — links to the product's own detail page */}
      <NextLink
        className="relative block h-44 shrink-0 overflow-hidden bg-surface-secondary"
        href={detailHref}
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
      <div className="flex flex-1 flex-col p-5">
        <NextLink
          className="mb-2 inline-block w-fit text-xs font-semibold uppercase tracking-wider text-accent transition-colors hover:text-accent/80"
          href={categoryHref(category.slug)}
        >
          {eyebrow ?? category.label}
        </NextLink>

        <h3 className="mb-1 font-display text-base font-bold leading-snug tracking-tight text-foreground">
          <NextLink className="underline-offset-4 hover:underline" href={detailHref}>
            {product.name}
          </NextLink>
        </h3>

        <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-muted">
          {product.description}
        </p>

        {/* Grade + pack sizes */}
        <div className="mb-4 border-t border-separator pt-4">
          {product.grade && (
            <p className="mb-0.5 text-xs uppercase tracking-widest text-foreground/30">
              {product.grade}
            </p>
          )}
          {packSizes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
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

        {quickDoc && (
          <a
            aria-label={`Download the ${documentType(quickDoc) === "sds" ? "Safety Data Sheet" : "spec sheet"} for ${product.name} (PDF)`}
            className="mb-3 inline-flex w-fit items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:text-accent"
            download
            href={documentDownloadHref(quickDoc)}
          >
            {documentType(quickDoc) === "sds" ? "SDS" : "Spec sheet"} (PDF) ↓
          </a>
        )}

        <AddToRfq categorySlug={category.slug} division={category.division} product={product} />
      </div>
    </article>
  );
};
