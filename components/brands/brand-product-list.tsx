import Image from "next/image";
import NextLink from "next/link";

import { listingBaseFor } from "@/lib/catalog/rules";
import { imageUrl } from "@/sanity/lib/image";
import { packLabel } from "@/sanity/lib/format";
import type { BrandProduct } from "@/sanity/lib/types";

const VISIBLE = 8;

const Row = ({ product }: { product: BrandProduct }) => {
  const category = product.category;
  const href = `${listingBaseFor(category?.division)}/${category?.slug}/${product.slug}`;
  const src = imageUrl(product.image, { width: 96, height: 96 });
  const packs = (product.packSizes ?? []).map(packLabel).filter(Boolean).join(", ");

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-separator py-3">
      <span aria-hidden="true" className="relative size-11 shrink-0 overflow-hidden rounded-full border border-separator bg-surface-secondary">
        {src ? <Image alt="" className="object-cover" fill sizes="44px" src={src} /> : null}
      </span>
      <NextLink className="min-w-0 flex-1 basis-56 font-semibold text-foreground underline-offset-4 hover:underline" href={href}>
        {product.name}
      </NextLink>
      <span className="w-36 text-sm text-muted">{category?.label}</span>
      <span className="w-24 text-sm text-muted">{packs || "On request"}</span>
    </li>
  );
};

/**
 * A brand's browsable products as a plain ruled list with a round picture
 * before each name. The first eight show; when there are more, "View all" opens
 * the products page filtered to this brand.
 */
export const BrandProductList = ({
  products,
  viewAllHref,
}: {
  products: BrandProduct[];
  viewAllHref: string;
}) => (
  <div>
    <ul className="border-t border-foreground">
      {products.slice(0, VISIBLE).map((product) => (
        <Row key={product._id} product={product} />
      ))}
    </ul>
    {products.length > VISIBLE && (
      <NextLink
        className="inline-block py-4 font-semibold text-foreground underline underline-offset-4 hover:text-accent"
        href={viewAllHref}
      >
        View all {products.length} products
      </NextLink>
    )}
  </div>
);
