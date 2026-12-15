/**
 * Hand-written result types for the queries in `queries.ts`.
 *
 * These mirror the GROQ projections closely enough for day-to-day work. Once
 * you run `npx sanity typegen generate` (see README / studio docs), you can
 * import the generated `*_QUERYResult` types from `@/sanity/types` instead and
 * delete this file.
 */

export type SanityImage = {
  _type: "image";
  asset?: { _ref: string; _type: "reference" };
  hotspot?: { x: number; y: number; height: number; width: number };
  crop?: { top: number; bottom: number; left: number; right: number };
  alt?: string | null;
};

/** The editor's optional SEO overrides (the `seo` object in Studio). */
export type SeoFields = {
  title?: string | null;
  description?: string | null;
  noIndex?: boolean | null;
  image?: SanityImage | null;
};

export type Division = "chemicals" | "medical";

export type PackSize = {
  _key: string;
  value: number | null;
  unit: string | null;
  label?: string | null;
};

export type ProductCategory = {
  _id: string;
  label: string | null;
  slug: string | null;
  division: Division | null;
  description: string | null;
  image: SanityImage | null;
  productCount?: number;
  /** Editors switch this on once a category's products are ready to show
   *  (CI-69). Missing or false keeps the category on the RFQ route. */
  catalogReady?: boolean | null;
  seo?: SeoFields | null;
  /** Set on a subcategory: the slug and label of its top-level parent. */
  parentSlug?: string | null;
  parentLabel?: string | null;
};

export type ProductDocumentType = "spec-sheet" | "sds" | "label" | "certificate" | "registration";

/** A PDF attached to a product (CI-27). Only entries with an uploaded file
 *  are returned, so `url` is always set. */
export type ProductDocument = {
  _key: string;
  type: ProductDocumentType | null;
  title: string | null;
  language: string | null;
  /** ISO date, e.g. "2026-03-01". */
  revisionDate: string | null;
  url: string;
  size: number | null;
  filename: string | null;
};

export type Product = {
  _id: string;
  name: string | null;
  slug: string | null;
  description: string | null;
  grade: string | null;
  packSizes: PackSize[] | null;
  image: SanityImage | null;
  /** Extra pictures (the primary one is `image`). Only entries with an asset. */
  gallery: (SanityImage & { _key: string })[] | null;
  /** Shown in the product drawer only when present. */
  brand: string | null;
  /** The brand page's slug, for the link back from the product page. */
  brandSlug?: string | null;
  itemCode?: string | null;
  seo?: SeoFields | null;
  _updatedAt?: string;
  casNumber: string | null;
  formula: string | null;
  applications: string[] | null;
  tag: string | null;
  available: boolean | null;
  documents: ProductDocument[] | null;
  isFeatured: boolean;
  isOnPromotion: boolean;
};

export type ProductWithCategory = Product & {
  category: ProductCategory | null;
};

/** PRODUCT_QUERY's shape — a single product for the detail page. */
export type ProductDetail = ProductWithCategory;

export type CategoryWithProducts = ProductCategory & {
  /** Subcategories (CATEGORY_QUERY only). */
  children?: ProductCategory[];
  /** Own products plus those of any subcategories. */
  products: Product[];
};

export type Promotion = {
  _id: string;
  headline: string | null;
  description: string | null;
  image: SanityImage | null;
  endDate: string | null;
};

/** PRODUCTS_BY_IDS_QUERY's shape — just what an RFQ line needs re-checking. */
export type RfqProductSnapshot = Pick<
  Product,
  "_id" | "name" | "slug" | "grade" | "packSizes" | "image" | "available"
> & {
  category: Pick<ProductCategory, "slug" | "division" | "image"> | null;
};

export type Brand = {
  _id: string;
  _updatedAt: string;
  name: string | null;
  slug: string | null;
  divisions: Division[] | null;
  logo: SanityImage | null;
  heroImage: SanityImage | null;
  description: string | null;
  about: string | null;
  website: string | null;
  seo: SeoFields | null;
  productCount?: number;
};

/** One product on a brand page: just what a row needs. */
export type BrandProduct = {
  _id: string;
  name: string | null;
  slug: string | null;
  packSizes: PackSize[] | null;
  image: SanityImage | null;
  category: ProductCategory | null;
};

/** BRAND_QUERY's shape. */
export type BrandWithProducts = Brand & { products: BrandProduct[] };

/** SOLUTION_QUERY's shape: an approved text page for a sector or need. */
export type SolutionPage = {
  _id: string;
  _updatedAt: string;
  title: string | null;
  slug: string | null;
  division: Division | null;
  intro: string | null;
  // Portable Text blocks; rendered by @portabletext/react.
  body: import("@portabletext/types").PortableTextBlock[] | null;
  ctaLabel: string | null;
  seo: SeoFields | null;
  brands: Pick<Brand, "_id" | "name" | "slug" | "about" | "description">[] | null;
  categories: ProductCategory[] | null;
};
