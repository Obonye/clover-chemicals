"use client";

import type { ComponentProps } from "react";

import { useEffect, useRef, useState } from "react";

import { ProductCard } from "@/components/product-card";
import { ProductPagination } from "@/components/product-pagination";
import { PRODUCTS_PER_PAGE, clampPage, pageCount, pageSlice, parsePage } from "@/lib/pagination";
import type { Product } from "@/sanity/lib/types";

type CategoryProductGridProps = {
  products: Product[];
  category: ComponentProps<typeof ProductCard>["category"];
};

/**
 * A category page's product grid, a page at a time. The page stays statically
 * generated: the current page lives in `?page=` and is read in the browser
 * (reading searchParams on the server would make every category render on
 * demand).
 */
export const CategoryProductGrid = ({ products, category }: CategoryProductGridProps) => {
  const [page, setPage] = useState(1);
  const gridRef = useRef<HTMLDivElement>(null);

  const totalPages = pageCount(products.length);
  const currentPage = clampPage(page, totalPages);
  const pageProducts = pageSlice(products, currentPage);
  const firstShown = (currentPage - 1) * PRODUCTS_PER_PAGE + 1;
  const lastShown = firstShown + pageProducts.length - 1;

  // Arriving on ?page=N (a shared link, or Back from a product).
  useEffect(() => {
    setPage(parsePage(new URLSearchParams(window.location.search).get("page")));
  }, []);

  // Keep ?page= in step without a server round trip.
  useEffect(() => {
    const url = new URL(window.location.href);

    if (currentPage > 1) url.searchParams.set("page", String(currentPage));
    else url.searchParams.delete("page");

    if (url.href !== window.location.href) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [currentPage]);

  function goToPage(next: number) {
    setPage(clampPage(next, totalPages));
    gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div ref={gridRef} className="scroll-mt-[calc(var(--header-h)+5rem)]">
      <p aria-live="polite" className="mb-8 text-xs uppercase tracking-widest text-muted">
        {totalPages > 1
          ? `Showing ${firstShown}–${lastShown} of ${products.length} products`
          : `${products.length} products`}
      </p>

      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-4">
        {pageProducts.map((product) => (
          <ProductCard key={product._id} category={category} eyebrow={product.grade} product={product} />
        ))}
      </div>

      <ProductPagination
        className="mt-10"
        page={currentPage}
        pageCount={totalPages}
        onPageChange={goToPage}
      />
    </div>
  );
};
