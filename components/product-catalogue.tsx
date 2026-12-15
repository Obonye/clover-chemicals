"use client";

import type { CSSProperties } from "react";

import { useEffect, useMemo, useRef, useState } from "react";
import NextLink from "next/link";
import { stegaClean } from "next-sanity";
import {
  Badge,
  Button,
  Drawer,
  ListBox,
  Select,
  Switch,
} from "@heroui/react";

import { BrandFilterPanel, type BrandOption } from "@/components/brand-filter-panel";
import { CategoryFilterPanel } from "@/components/category-filter-panel";
import { ProductCard } from "@/components/product-card";
import { ProductPagination } from "@/components/product-pagination";
import { ProductSearch } from "@/components/product-search";
import { RangeQuoteModal, type QuoteRange } from "@/components/rfq/range-quote-modal";
import { listingSeo } from "@/lib/listing-seo";
import { PRODUCTS_PER_PAGE, clampPage, pageCount, pageSlice } from "@/lib/pagination";
import type { Division, ProductCategory, ProductWithCategory } from "@/sanity/lib/types";

type SortKey = "name" | "featured";

const SORT_OPTIONS: { id: SortKey; label: string }[] = [
  { id: "name", label: "Name (A–Z)" },
  { id: "featured", label: "Featured first" },
];

const FilterIcon = () => (
  <svg fill="none" height={16} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" width={16}>
    <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

type ProductCatalogueProps = {
  products: ProductWithCategory[];
  categories: ProductCategory[];
  initialQuery: string;
  initialCategory: string;
  /** From `?brand=`: comma-separated brand slugs. Empty or absent means every brand. */
  initialBrand?: string;
  initialOnPromotion: boolean;
  initialSort: string;
  /** From `?page=`; 1 when absent. */
  initialPage?: number;
  /** The division this listing belongs to (/[division]/products). Its theme
   *  comes from the route, so nothing here swaps colours or offers a switch. */
  lockedDivision: Division;
  /** "Clover Chemicals": the heading when nothing specific is ticked. */
  divisionName: string;
  /** Where the URL-sync effect below rewrites to. Defaults to /products. */
  basePath?: string;
  /** Ranges whose products aren't listed online yet. They show as chips too;
   *  picking one shows an "add to my quote" panel instead of the grid. */
  pendingCategories?: ProductCategory[];
};

export const ProductCatalogue = ({
  products,
  categories,
  initialQuery,
  initialCategory,
  initialBrand = "",
  initialOnPromotion,
  initialSort,
  initialPage = 1,
  lockedDivision,
  divisionName,
  basePath = "/products",
  pendingCategories = [],
}: ProductCatalogueProps) => {
  // Slugs can carry invisible stega markers in Draft Mode; compare clean ones.
  const slugOf = (c: { slug?: string | null } | null | undefined) => stegaClean(c?.slug ?? "");

  const [query, setQuery] = useState(initialQuery);
  const toQuoteRange = (c: ProductCategory | undefined): QuoteRange | null =>
    c?.slug ? { slug: stegaClean(c.slug), name: stegaClean(c.label ?? "this range") } : null;
  // A range that isn't listed yet isn't a filter: picking it (or arriving with
  // it in the URL) opens the quote modal and leaves the grid as it was.
  const [quoteRange, setQuoteRange] = useState<QuoteRange | null>(() =>
    toQuoteRange(pendingCategories.find((c) => slugOf(c) === initialCategory)),
  );
  // Selected category slugs; empty means every category. `?category=` holds
  // them comma-separated (a single slug still works, as old links use).
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() =>
    initialCategory
      .split(",")
      .map((slug) => slug.trim())
      .filter(
        (slug) => slug && slug !== "all" && !pendingCategories.some((c) => slugOf(c) === slug),
      ),
  );
  const [selectedBrands, setSelectedBrands] = useState<string[]>(() =>
    initialBrand
      .split(",")
      .map((slug) => slug.trim())
      .filter(Boolean),
  );
  const division = lockedDivision;
  const [onPromotion, setOnPromotion] = useState(initialOnPromotion);
  const [sort, setSort] = useState<SortKey>(initialSort === "featured" ? "featured" : "name");
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [page, setPage] = useState(initialPage);
  const resultsRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [toolbarHeight, setToolbarHeight] = useState(0);

  // The sidebar sticks just below the sticky toolbar, whatever height that is
  // (the promotion switch makes it taller on desktop).
  useEffect(() => {
    const el = toolbarRef.current;

    if (!el) return;
    const observer = new ResizeObserver(() => setToolbarHeight(el.offsetHeight));

    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  // Any change to what's being filtered starts again from page 1. Done during
  // render (not in an effect) so the first paint after a filter change is
  // already page 1, and so arriving on ?page=3 isn't reset on mount.
  const filterKey = JSON.stringify([query.trim(), selectedCategories, selectedBrands, division, onPromotion, sort]);
  const [pagedFilterKey, setPagedFilterKey] = useState(filterKey);

  if (pagedFilterKey !== filterKey) {
    setPagedFilterKey(filterKey);
    setPage(1);
  }

  // Categories available for the chosen division — narrows the dialog's list
  // so a division + category combo can never land on a dead zero-result page.
  const inDivision = (c: ProductCategory) => c.division === division;
  const listedCategories = useMemo(() => categories.filter(inDivision), [categories, division]);
  const unlistedCategories = useMemo(
    () => pendingCategories.filter(inDivision),
    [pendingCategories, division],
  );

  // Products per category, for the counts beside each checkbox.
  const countBySlug = useMemo(() => {
    const counts: Record<string, number> = {};

    for (const product of products) {
      const slug = slugOf(product.category);

      if (slug) counts[slug] = (counts[slug] ?? 0) + 1;
    }

    return counts;
  }, [products]);

  // The brands that have listed products in this division, with counts.
  const brandOptions = useMemo<BrandOption[]>(() => {
    const byBrand = new Map<string, BrandOption>();

    for (const product of products) {
      const slug = stegaClean(product.brandSlug ?? "");

      if (!slug || !product.brand || product.category?.division !== division) continue;

      const existing = byBrand.get(slug);

      if (existing) existing.count += 1;
      else byBrand.set(slug, { slug, name: product.brand, count: 1 });
    }

    return Array.from(byBrand.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [products, division]);

  // If switching division drops a selected category out of view, deselect it.
  useEffect(() => {
    const visible = new Set(listedCategories.map((c) => slugOf(c)));

    setSelectedCategories((prev) =>
      prev.every((slug) => visible.has(slug)) ? prev : prev.filter((slug) => visible.has(slug)),
    );
  }, [listedCategories]);

  const results = useMemo(() => {
    let list = products;

    list = list.filter((product) => product.category?.division === division);

    if (selectedCategories.length > 0) {
      list = list.filter((product) => selectedCategories.includes(slugOf(product.category)));
    }

    if (selectedBrands.length > 0) {
      list = list.filter((product) => selectedBrands.includes(stegaClean(product.brandSlug ?? "")));
    }

    if (onPromotion) {
      list = list.filter((product) => product.isOnPromotion);
    }

    const needle = stegaClean(query).trim().toLowerCase();

    if (needle) {
      list = list.filter((product) => {
        const haystack = stegaClean(
          `${product.name ?? ""} ${product.description ?? ""} ${product.category?.label ?? ""}`,
        ).toLowerCase();

        return haystack.includes(needle);
      });
    }

    if (sort === "featured") {
      list = [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    }

    return list;
  }, [products, division, selectedCategories, selectedBrands, onPromotion, query, sort]);

  // The heading follows what is ticked, the same rules as the page's title
  // (lib/listing-seo.ts), so the visible text and the search text agree.
  const listing = useMemo(
    () =>
      listingSeo(
        { basePath, divisionName, categories: selectedCategories, brands: selectedBrands },
        listedCategories.map((c) => ({ slug: slugOf(c), label: stegaClean(c.label ?? ""), description: stegaClean(c.description ?? "") })),
        brandOptions.map((b) => ({ slug: b.slug, name: stegaClean(b.name) })),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [basePath, divisionName, selectedCategories, selectedBrands, listedCategories, brandOptions],
  );

  const totalPages = pageCount(results.length);
  const currentPage = clampPage(page, totalPages);
  const pageResults = pageSlice(results, currentPage);
  const firstShown = (currentPage - 1) * PRODUCTS_PER_PAGE + 1;
  const lastShown = firstShown + pageResults.length - 1;

  function goToPage(next: number) {
    setPage(clampPage(next, totalPages));
    // Back to the top of the results, not the top of the page (the filters
    // stay where they were). scroll-margin keeps it clear of the header.
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Keep the URL in sync so results stay shareable/bookmarkable — default
  // values are omitted entirely so a filter-free view stays at bare basePath.
  useEffect(() => {
    const params = new URLSearchParams();

    if (query.trim()) params.set("q", query.trim());
    if (selectedCategories.length > 0) params.set("category", selectedCategories.join(","));
    if (selectedBrands.length > 0) params.set("brand", selectedBrands.join(","));
    if (onPromotion) params.set("promotion", "true");
    if (sort !== "name") params.set("sort", sort);
    if (currentPage > 1) params.set("page", String(currentPage));

    const qs = params.toString();
    const next = qs ? `${basePath}?${qs}` : basePath;

    // history.replaceState, not router.replace: the router would re-render
    // the page on the server (and resend every product) on each keystroke.
    // Next keeps useSearchParams in sync with native history calls.
    if (next !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(window.history.state, "", next);
    }
  }, [
    query,
    selectedCategories,
    selectedBrands,
    division,
    onPromotion,
    sort,
    currentPage,
    basePath,
  ]);

  // Only worth showing the toggle at all when something is actually on
  // promotion — otherwise it's a control that can never do anything.
  const hasPromotion = products.some((product) => product.isOnPromotion);

  const activeFilterCount =
    (onPromotion ? 1 : 0) +
    (sort !== "name" ? 1 : 0) +
    selectedCategories.length +
    selectedBrands.length;
  const hasActiveFilters =
    activeFilterCount > 0 || selectedCategories.length > 0 || query.trim() !== "";

  function clearFilters() {
    setQuery("");
    setSelectedCategories([]);
    setSelectedBrands([]);
    setOnPromotion(false);
    setSort("name");
  }

  const sortSelect = (
    <Select aria-label="Sort products" value={sort} onChange={(value) => setSort(value as SortKey)}>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {SORT_OPTIONS.map((option) => (
            <ListBox.Item key={option.id} id={option.id} textValue={option.label}>
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );

  const categoryPanel = (onBeforeQuote?: () => void) => (
    <CategoryFilterPanel
      categories={listedCategories}
      counts={countBySlug}
      pending={unlistedCategories}
      selected={selectedCategories}
      onChange={setSelectedCategories}
      onRequestQuote={(category) => {
        onBeforeQuote?.();
        setQuoteRange(toQuoteRange(category));
      }}
    />
  );

  const brandPanel = <BrandFilterPanel brands={brandOptions} selected={selectedBrands} onChange={setSelectedBrands} />;

  const promotionSwitch = (
    <Switch isSelected={onPromotion} onChange={setOnPromotion}>
      <Switch.Control>
        <Switch.Thumb />
      </Switch.Control>
      <Switch.Content>On Promotion</Switch.Content>
    </Switch>
  );

  return (
    <>
      {/* Mobile filter sheet — Categories + Sort, mirrors the sidebar's desktop controls */}
      <Drawer>
        <Drawer.Backdrop isOpen={isFilterSheetOpen} onOpenChange={setIsFilterSheetOpen}>
          <Drawer.Content placement="bottom">
            <Drawer.Dialog>
              <Drawer.Handle />
              <Drawer.Header>
                <Drawer.Heading>Filters</Drawer.Heading>
              </Drawer.Header>
              <Drawer.Body className="flex max-h-[70vh] flex-col gap-6 overflow-y-auto">
                {categoryPanel(() => setIsFilterSheetOpen(false))}
                {brandPanel}

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium uppercase tracking-widest text-muted">
                    Sort by
                  </span>
                  <div className="w-full">{sortSelect}</div>
                </div>
              </Drawer.Body>
              <Drawer.Footer>
                <Button
                  slot="close"
                  variant="ghost"
                  onPress={() => {
                    setSelectedCategories([]);
                    setSelectedBrands([]);
                    setOnPromotion(false);
                    setSort("name");
                  }}
                >
                  Clear
                </Button>
                <Button slot="close" variant="primary">
                  Done
                </Button>
              </Drawer.Footer>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer>

      {/* Toolbar (desktop) + results */}
      <div className="bg-background">
        <div
          className="mx-auto max-w-[1280px] px-6 pb-8 pt-0 lg:px-12"
          style={{ "--toolbar-h": `${toolbarHeight}px` } as CSSProperties}
        >
          {/* Search + filters: sticky under the header while the results scroll */}
          <div
            ref={toolbarRef}
            className="sticky top-[var(--header-h)] z-30 -mx-6 border-b border-separator bg-background/95 px-6 py-3 backdrop-blur-sm mb-6 lg:-mx-12 lg:mb-8 lg:px-12 lg:py-4"
          >
            <div className="flex items-center gap-3 lg:hidden">
              <ProductSearch className="min-w-0 flex-1" value={query} onChange={setQuery} />

              <Badge.Anchor>
                <Button
                  aria-label="Filters"
                  variant="outline"
                  onPress={() => setIsFilterSheetOpen(true)}
                >
                  <FilterIcon />
                  Filters
                </Button>
                {activeFilterCount > 0 && (
                  <Badge color="accent" size="sm">
                    {activeFilterCount}
                  </Badge>
                )}
              </Badge.Anchor>
            </div>
            <div className="hidden flex-col gap-4 lg:flex">
              <div className="flex items-center gap-4">
                <ProductSearch className="min-w-0 flex-1" value={query} onChange={setQuery} />
                <div className="w-48 shrink-0">{sortSelect}</div>
              </div>
              {hasPromotion && promotionSwitch}
            </div>
          </div>

          {/* Mobile-only: kept out of the Filters drawer since it'd be too
              easy to miss tucked away in there. Desktop shows it in the toolbar. */}
          {hasPromotion && <div className="py-4 lg:hidden">{promotionSwitch}</div>}

          <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-10">
            {/* Category filter — sticky left sidebar on desktop (mobile: in the Filters drawer) */}
            <aside
              aria-label="Filters"
              className="sticky top-[calc(var(--header-h)+var(--toolbar-h,0px)+1rem)] hidden max-h-[calc(100svh-var(--header-h)-var(--toolbar-h,0px)-2rem)] overflow-y-auto rounded-2xl border border-separator bg-surface p-5 lg:block"
            >
              <div className="flex flex-col gap-6">
                {categoryPanel()}
                {brandPanel}
              </div>
            </aside>

            {/* Results */}
            <div ref={resultsRef} className="min-w-0 scroll-mt-[calc(var(--header-h)+1.5rem)]">
              <header className="mb-6">
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground">{listing.heading}</h1>
                {listing.intro && <p className="mt-2 max-w-[60ch] text-base text-muted">{listing.intro}</p>}
              </header>

              <p aria-live="polite" className="mb-6 text-sm text-muted">
                {totalPages > 1
                  ? `Showing ${firstShown}–${lastShown} of ${results.length} products`
                  : `${results.length} product${results.length === 1 ? "" : "s"}`}
              </p>

              {results.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
                    {pageResults.map((product) => (
                      <ProductCard
                        key={product._id}
                        category={
                          product.category ?? {
                            label: null,
                            slug: null,
                            image: null,
                          }
                        }
                        product={product}
                      />
                    ))}
                  </div>
                  <ProductPagination
                    className="mt-10"
                    page={currentPage}
                    pageCount={totalPages}
                    onPageChange={goToPage}
                  />
                </>
              ) : (
                <div className="flex flex-col items-start gap-4 py-4">
                  <p className="text-base text-muted">
                    No products matched your filters. Try a different term, or speak to our team
                    about custom sourcing.
                  </p>
                  <div className="flex items-center gap-6">
                    {hasActiveFilters && (
                      <button
                        className="text-xs font-medium uppercase tracking-widest text-accent transition-colors hover:text-accent/75"
                        type="button"
                        onClick={clearFilters}
                      >
                        Clear filters
                      </button>
                    )}
                    <NextLink
                      className="text-xs font-medium uppercase tracking-widest text-accent transition-colors hover:text-accent/75"
                      href="/contact"
                    >
                      Contact Us{" "}
                      <span aria-hidden="true" className="arrow-nudge">
                        →
                      </span>
                    </NextLink>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <RangeQuoteModal range={quoteRange} onClose={() => setQuoteRange(null)} />
    </>
  );
};
