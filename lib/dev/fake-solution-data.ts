import type { SolutionPage } from "@/sanity/lib/types";

/**
 * TEMPORARY, development only. A sample Solutions page so the layout can be
 * seen before any real page is approved in Sanity. Nothing here is written to
 * Sanity, and it never reaches the sitemap.
 *
 * - Runs only under `next dev` (NODE_ENV === "development"); in a production
 *   build it returns the page untouched.
 * - Never replaces a real page: it only fills in when Sanity has none.
 * - Open /chemical/solutions/hospital-hygiene. Set
 *   NEXT_PUBLIC_FAKE_PRODUCT_DATA=off in .env.local to switch it off.
 *
 * Delete this file, and its one call in app/[division]/solutions/[slug]/page.tsx,
 * when no longer needed.
 */

const block = (key: string, style: "normal" | "h2", text: string) => ({
  _type: "block" as const,
  _key: key,
  style,
  markDefs: [],
  children: [{ _type: "span" as const, _key: `${key}-s`, text, marks: [] }],
});

const SAMPLE: SolutionPage = {
  _id: "dev-solution-hospital-hygiene",
  _updatedAt: "2026-12-15T00:00:00Z",
  title: "Hospital hygiene solutions in Botswana",
  slug: "hospital-hygiene",
  division: "chemicals",
  intro:
    "Sample copy for layout only. A short opening answer written by Clover in Studio, using the page's main phrase once and naturally.",
  body: [
    block("a", "h2", "Wards and patient rooms"),
    block("b", "normal", "Sample copy. Surface cleaning and housekeeping products for wards and patient rooms."),
    block("c", "h2", "Washrooms and hand hygiene"),
    block("d", "normal", "Sample copy. Soap, sanitiser, tissue and towels for public and staff washrooms."),
    block("e", "h2", "Laundry"),
    block("f", "normal", "Sample copy. Laundry chemicals for linen and uniforms."),
  ],
  ctaLabel: "Request a hospital hygiene assessment",
  seo: null,
  brands: [
    { _id: "dev-b1", name: "Kimberly-Clark Professional", slug: "kimberly-clark-professional", about: null, description: null },
    { _id: "dev-b2", name: "Diversey", slug: "diversey", about: null, description: null },
  ],
  categories: [
    { _id: "dev-c1", label: "Cleaning Chemicals", slug: "cleaning-chemicals", division: "chemicals", description: null, image: null, catalogReady: false },
    { _id: "dev-c2", label: "Specialty Chemicals", slug: "specialty-chemicals", division: "chemicals", description: null, image: null, catalogReady: false },
  ],
};

export function withFakeSolution(
  page: SolutionPage | null,
  divisionSlug: string,
  slug: string,
): SolutionPage | null {
  if (process.env.NODE_ENV !== "development" || process.env.NEXT_PUBLIC_FAKE_PRODUCT_DATA === "off") return page;

  if (page) return page;

  return divisionSlug === "chemical" && slug === SAMPLE.slug ? SAMPLE : null;
}
