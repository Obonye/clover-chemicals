/**
 * Automatic SEO text, with no framework imports so it can be tested on its own
 * (seo.test.ts). Three layers, first one that has a value wins:
 *   1. the editor's `seo` fields in Sanity,
 *   2. the template here, built from what is already entered,
 *   3. nothing: the caller falls back to the site default.
 *
 * Nothing is stored, so the text can't go stale, and one template change
 * updates every page. The templates only restate fields that exist. They never
 * add a claim (food-grade, biodegradable, disinfectant…): see seo.test.ts.
 *
 * The Studio preview panel mirrors these templates
 * (clover-industries-cms/studio/lib/seoTemplate.ts). Keep the two in step.
 */

export const SITE_NAME = "Clover Industries";

export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;

/** The editor-controlled `seo` object on a Sanity document. */
export type SeoOverride = {
  title?: string | null;
  description?: string | null;
  noIndex?: boolean | null;
} | null;

export type PageSeo = {
  title: string;
  description: string;
  /** True when the page must stay out of search results and the sitemap. */
  noIndex: boolean;
};

const clean = (value: string | null | undefined): string => (value ?? "").replace(/\s+/g, " ").trim();

/** Cuts at a word boundary and adds an ellipsis only when it had to cut. */
export function clip(text: string, max: number): string {
  const value = clean(text);

  if (value.length <= max) return value;

  const cut = value.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");

  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** "{main} | Clover Industries" when it fits, otherwise just the main part. */
export function fitTitle(main: string, suffix = SITE_NAME, max = TITLE_MAX): string {
  const full = `${clean(main)} | ${suffix}`;

  return full.length <= max ? full : clip(main, max);
}

/** Applies the editor's values over the generated ones, field by field. */
export function withOverride(auto: PageSeo, override: SeoOverride | undefined, indexable = true): PageSeo {
  return {
    title: clean(override?.title) ? clip(clean(override?.title), TITLE_MAX) : auto.title,
    description: clean(override?.description)
      ? clip(clean(override?.description), DESCRIPTION_MAX)
      : auto.description,
    noIndex: override?.noIndex === true || !indexable,
  };
}

// Brands -------------------------------------------------------------------

export type BrandSeoInput = {
  name: string | null;
  about?: string | null;
  description?: string | null;
  seo?: SeoOverride;
};

/** A brand page is indexable once it says something: an intro or a description. */
export function brandIsIndexable(brand: BrandSeoInput): boolean {
  return Boolean(clean(brand.name)) && Boolean(clean(brand.about) || clean(brand.description));
}

export function brandSeo(brand: BrandSeoInput): PageSeo {
  const name = clean(brand.name) || "Brand";
  const body = clean(brand.about) || clean(brand.description);

  return withOverride(
    {
      title: fitTitle(`${name} Products in Botswana`),
      description: clip(
        body || `${name} products supplied in Botswana by ${SITE_NAME}. Browse ranges and request a quote.`,
        DESCRIPTION_MAX,
      ),
      noIndex: false,
    },
    brand.seo,
    brandIsIndexable(brand),
  );
}

// Categories ---------------------------------------------------------------

export type CategorySeoInput = {
  label: string | null;
  description?: string | null;
  seo?: SeoOverride;
};

export function categorySeo(category: CategorySeoInput): PageSeo {
  const label = clean(category.label) || "Products";

  return withOverride(
    {
      title: fitTitle(`${label} Suppliers in Botswana`),
      description: clip(
        clean(category.description) || `${label} supplied in Botswana by ${SITE_NAME}. Request a quote.`,
        DESCRIPTION_MAX,
      ),
      noIndex: false,
    },
    category.seo,
  );
}

// Products -----------------------------------------------------------------

export type ProductSeoInput = {
  name: string | null;
  grade?: string | null;
  description?: string | null;
  categoryLabel?: string | null;
  brandName?: string | null;
  /** Display labels such as "25 L", already formatted. */
  packLabels?: string[];
  seo?: SeoOverride;
};

const UNITS: Record<string, string> = {
  l: "(?:l|lt|ltr|litres?|liters?)",
  ml: "(?:ml)",
  kg: "(?:kg|kgs)",
  g: "(?:g|gr|gm|grams?)",
};

/** True when the name already says this size ("… 25lt" covers "25 L", but not "5 L"). */
function nameMentions(name: string, label: string): boolean {
  const match = /^\s*([\d.]+)\s*([a-zA-Z]+)/.exec(label);

  if (!match) return name.toLowerCase().includes(label.toLowerCase());

  const unit = UNITS[match[2].toLowerCase()] ?? match[2].toLowerCase();
  const number = match[1].replace(/\./g, "\\.");

  return new RegExp(`(?:^|[^\\d.])${number}\\s*${unit}(?![a-z])`, "i").test(name);
}

/** Pack sizes already written in the product name ("… 25lt") aren't repeated. */
export function packsNotInName(name: string, packLabels: string[]): string[] {
  return packLabels.filter((label) => !nameMentions(name, label));
}

/**
 * A product page is indexable once it has real content of its own. Most
 * products start as a name, a code and a pack size, which would make hundreds
 * of near-identical pages; those stay out of search until someone writes a
 * description.
 */
export function productIsIndexable(product: ProductSeoInput): boolean {
  return Boolean(clean(product.name)) && Boolean(clean(product.description));
}

export function productSeo(product: ProductSeoInput): PageSeo {
  const name = clean(product.name) || "Product";
  const display = clean(product.grade) ? `${name} (${clean(product.grade)})` : name;
  const category = clean(product.categoryLabel);
  const withCategory = category ? `${display} – ${category} | ${SITE_NAME}` : "";
  const title = withCategory && withCategory.length <= TITLE_MAX ? withCategory : fitTitle(display);

  const packs = packsNotInName(name, product.packLabels ?? []);
  const facts = [
    clean(product.brandName) ? `${name} by ${clean(product.brandName)}` : name,
    packs.length > 0 ? `available in ${packs.join(", ")}` : "",
  ].filter(Boolean);

  return withOverride(
    {
      title,
      description: clip(
        clean(product.description) ||
          `${facts.join(", ")}. Supplied in Botswana by ${SITE_NAME}. Request a quote.`,
        DESCRIPTION_MAX,
      ),
      noIndex: false,
    },
    product.seo,
    productIsIndexable(product),
  );
}

// Solutions pages ----------------------------------------------------------

export type SolutionSeoInput = {
  title: string | null;
  intro?: string | null;
  seo?: SeoOverride;
};

export function solutionSeo(page: SolutionSeoInput): PageSeo {
  const heading = clean(page.title) || "Solutions";

  return withOverride(
    {
      title: fitTitle(heading),
      description: clip(clean(page.intro) || `${heading}. Supplied by ${SITE_NAME}. Request a quote.`, DESCRIPTION_MAX),
      noIndex: false,
    },
    page.seo,
  );
}
