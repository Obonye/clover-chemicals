import { defineQuery } from "next-sanity";

// Shared projections ---------------------------------------------------------

const PRODUCT_FIELDS = /* groq */ `
  _id,
  name,
  "slug": slug.current,
  description,
  grade,
  packSizes[]{ _key, value, unit, label },
  image,
  "gallery": gallery[defined(asset)]{ _key, _type, alt, asset, hotspot, crop },
  "brand": brand->name,
  "brandSlug": brand->slug.current,
  itemCode,
  "seo": seo{ title, description, noIndex },
  _updatedAt,
  casNumber,
  formula,
  applications,
  tag,
  available,
  "documents": documents[defined(file.asset)]{
    _key,
    type,
    title,
    language,
    revisionDate,
    "url": file.asset->url,
    "size": file.asset->size,
    "filename": file.asset->originalFilename
  },
  "isFeatured": count(*[_type == "homepage" && references(^._id)]) > 0,
  "isOnPromotion": count(*[
    _type == "promotion" &&
    references(^._id) &&
    dateTime(now()) >= dateTime(startDate) &&
    dateTime(now()) <= dateTime(endDate)
  ]) > 0
`;

const CATEGORY_FIELDS = /* groq */ `
  _id,
  label,
  "slug": slug.current,
  division,
  description,
  image,
  catalogReady,
  "seo": seo{ title, description, noIndex },
  "parentSlug": parentCategory->slug.current,
  "parentLabel": parentCategory->label
`;

/** A category's own products plus those of its subcategories (one level). */
const CATEGORY_PRODUCTS = /* groq */ `
  *[_type == "product" && (category._ref == ^._id || category->parentCategory._ref == ^._id)] | order(name asc) {
    ${PRODUCT_FIELDS}
  }
`;

const BRAND_FIELDS = /* groq */ `
  _id,
  _updatedAt,
  name,
  "slug": slug.current,
  divisions,
  logo,
  heroImage,
  description,
  about,
  website,
  "seo": seo{ title, description, noIndex, image }
`;

// Queries ------------------------------------------------------------------

/** Approved solutions pages only: anything else never reaches the site. */
export const SOLUTIONS_QUERY = defineQuery(`
  *[_type == "solutionPage" && reviewStatus == "approved" && defined(slug.current)]{
    "slug": slug.current, division, reviewStatus, _updatedAt, "seo": seo{ noIndex }
  }
`);

export const SOLUTION_QUERY = defineQuery(`
  *[_type == "solutionPage" && reviewStatus == "approved" && slug.current == $slug][0]{
    _id,
    _updatedAt,
    title,
    "slug": slug.current,
    division,
    intro,
    body,
    ctaLabel,
    "seo": seo{ title, description, noIndex, image },
    "brands": brands[]->{ _id, name, "slug": slug.current, about, description }[defined(slug)],
    "categories": categories[]->{ ${CATEGORY_FIELDS} }
  }
`);

/** Every brand, for the brand index, the sitemap and "other brands" links. */
export const BRANDS_QUERY = defineQuery(`
  *[_type == "brand" && defined(slug.current)] | order(name asc) {
    ${BRAND_FIELDS},
    "productCount": count(*[_type == "product" && brand._ref == ^._id])
  }
`);

/** Brand slugs — for generateStaticParams. */
export const BRAND_SLUGS_QUERY = defineQuery(`
  *[_type == "brand" && defined(slug.current)]{ "slug": slug.current }
`);

/** One brand by slug, with the products linked to it and each one's category. */
export const BRAND_QUERY = defineQuery(`
  *[_type == "brand" && slug.current == $slug][0] {
    ${BRAND_FIELDS},
    "products": *[_type == "product" && brand._ref == ^._id] | order(name asc) {
      _id,
      name,
      "slug": slug.current,
      packSizes[]{ _key, value, unit, label },
      image,
      "category": category->{ ${CATEGORY_FIELDS} }
    }
  }
`);

/** All categories, ordered by the orderable-document-list rank. */
export const CATEGORIES_QUERY = defineQuery(`
  *[_type == "productCategory"] | order(orderRank) {
    ${CATEGORY_FIELDS},
    "productCount": count(*[_type == "product" && (category._ref == ^._id || category->parentCategory._ref == ^._id)])
  }
`);

/** Category slugs, with whether each is ready to show — for generateStaticParams and the sitemap. */
export const CATEGORY_SLUGS_QUERY = defineQuery(`
  *[_type == "productCategory" && defined(slug.current)]{ "slug": slug.current, catalogReady }
`);

/** One category by slug, with its products inlined. */
export const CATEGORY_QUERY = defineQuery(`
  *[_type == "productCategory" && slug.current == $slug][0] {
    ${CATEGORY_FIELDS},
    "children": *[_type == "productCategory" && parentCategory._ref == ^._id] | order(orderRank) {
      ${CATEGORY_FIELDS}
    },
    "products": ${CATEGORY_PRODUCTS}
  }
`);

/**
 * One product by slug, for the product detail page. Looked up by slug
 * alone (not scoped to a category) so the page can tell a stale/incorrect
 * category segment in the URL apart from an unknown product, and redirect
 * to the product's real category instead of 404ing.
 */
export const PRODUCT_QUERY = defineQuery(`
  *[_type == "product" && slug.current == $slug][0] {
    ${PRODUCT_FIELDS},
    category->{ ${CATEGORY_FIELDS} }
  }
`);

/** Category + product slug pairs — for generateStaticParams. */
export const PRODUCT_SLUGS_QUERY = defineQuery(`
  *[_type == "product" && defined(slug.current) && defined(category->slug.current)] {
    "category": category->slug.current,
    "product": slug.current,
    "categoryReady": category->catalogReady
  }
`);

/** Full catalogue: every category (ordered) with its products inlined. */
export const CATALOGUE_QUERY = defineQuery(`
  *[_type == "productCategory"] | order(orderRank) {
    ${CATEGORY_FIELDS},
    "products": *[_type == "product" && references(^._id)] | order(name asc) {
      ${PRODUCT_FIELDS}
    }
  }
`);

/** Every product with its category — for the search page and card grids. */
export const ALL_PRODUCTS_QUERY = defineQuery(`
  *[_type == "product"] | order(name asc) {
    ${PRODUCT_FIELDS},
    category->{ ${CATEGORY_FIELDS} }
  }
`);

/** A division's homepage — curated, ordered featured products. */
export const HOMEPAGE_FEATURED_QUERY = defineQuery(`
  *[_id == $id][0].featuredProducts[]->{
    ${PRODUCT_FIELDS},
    category->{ ${CATEGORY_FIELDS} }
  }
`);

/**
 * The active promotion for a division, if any — the one closest to ending
 * wins when more than one is running at once.
 */
export const ACTIVE_PROMOTION_QUERY = defineQuery(`
  *[
    _type == "promotion" &&
    division == $division &&
    dateTime(now()) >= dateTime(startDate) &&
    dateTime(now()) <= dateTime(endDate)
  ] | order(endDate asc) [0] {
    _id,
    headline,
    description,
    image,
    endDate
  }
`);

/** Categories by slug, for re-checking product-range lines when an RFQ is sent (CI-75). */
export const RFQ_CATEGORIES_QUERY = defineQuery(`
  *[_type == "productCategory" && slug.current in $slugs] {
    "slug": slug.current,
    label,
    division
  }
`);

/**
 * The current state of specific products, by `_id` — the /rfq page re-checks
 * a browser-held list against this (deleted, unavailable, renamed, pack size
 * gone), and the RFQ submit action re-builds lines from it (CI-22).
 */
export const PRODUCTS_BY_IDS_QUERY = defineQuery(`
  *[_type == "product" && _id in $ids] {
    _id,
    name,
    "slug": slug.current,
    grade,
    packSizes[]{ _key, value, unit, label },
    image,
    available,
    category->{ "slug": slug.current, division, image }
  }
`);
