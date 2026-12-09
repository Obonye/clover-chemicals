/**
 * Paging maths for product grids, kept framework-free so it can be tested on
 * its own (pagination.test.ts).
 */

/** Four columns on desktop, so 24 is six full rows. */
export const PRODUCTS_PER_PAGE = 24;

export function pageCount(total: number, perPage = PRODUCTS_PER_PAGE): number {
  return Math.max(1, Math.ceil(total / perPage));
}

/** Keeps a page number inside 1..count. */
export function clampPage(page: number, count: number): number {
  if (!Number.isFinite(page)) return 1;

  return Math.min(Math.max(1, Math.trunc(page)), Math.max(1, count));
}

/** Reads `?page=` (or anything else) as a page number; bad input is page 1. */
export function parsePage(value: string | null | undefined): number {
  const n = Number.parseInt(value ?? "", 10);

  return Number.isFinite(n) && n > 0 ? n : 1;
}

/** The slice of `items` shown on `page`. */
export function pageSlice<T>(items: T[], page: number, perPage = PRODUCTS_PER_PAGE): T[] {
  const start = (page - 1) * perPage;

  return items.slice(start, start + perPage);
}

/**
 * The buttons to show: always the first and last page, the current page and
 * its neighbours, with "ellipsis" for each gap of more than one page.
 * e.g. page 6 of 18 → [1, "ellipsis", 5, 6, 7, "ellipsis", 18]
 */
export function pageItems(page: number, count: number): (number | "ellipsis")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);

  const current = clampPage(page, count);
  const pages = new Set([1, count, current - 1, current, current + 1]);
  // Near either end, show a run of five so the row keeps a steady width.
  if (current <= 3) [2, 3, 4, 5].forEach((p) => pages.add(p));
  if (current >= count - 2) [count - 4, count - 3, count - 2, count - 1].forEach((p) => pages.add(p));

  const sorted = Array.from(pages).filter((p) => p >= 1 && p <= count).sort((a, b) => a - b);
  const out: (number | "ellipsis")[] = [];

  sorted.forEach((p, i) => {
    const prev = sorted[i - 1];

    if (prev !== undefined && p - prev === 2) out.push(prev + 1);
    else if (prev !== undefined && p - prev > 2) out.push("ellipsis");
    out.push(p);
  });

  return out;
}
