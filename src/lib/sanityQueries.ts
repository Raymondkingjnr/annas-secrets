import { groq } from "next-sanity";

export type ProductsQueryParams = {
  categorySlug?: string;
  searchPattern?: string;
  minPrice?: number;
  maxPrice?: number;
};

export type ProductAvailability = "all" | "in" | "out";
export type ProductSort = "newest" | "price-asc" | "price-desc" | "name-asc";

// Extra shop filters. Prices go through $params; availability and sort are whitelisted.
export type ProductFilters = {
  minPrice?: number;
  maxPrice?: number;
  availability?: ProductAvailability;
  sort?: ProductSort;
};

const SORT_ORDER: Record<ProductSort, string> = {
  newest: "_createdAt desc",
  "price-asc": "coalesce(discountPrice, price) asc",
  "price-desc": "coalesce(discountPrice, price) desc",
  "name-asc": "lower(name) asc",
};

const AVAILABILITY_FILTER: Record<
  Exclude<ProductAvailability, "all">,
  string
> = {
  in: "stock > 0",
  out: "(!defined(stock) || stock <= 0)",
};

const isPrice = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= 0;

// Shared by the product list and its count so both always agree.
const buildProductFilters = (
  categorySlug?: string,
  searchQuery?: string,
  extra: ProductFilters = {},
) => {
  const params: ProductsQueryParams = {};
  const filters = [`_type == "product"`];

  if (categorySlug) {
    filters.push(`$categorySlug in categories[]->slug.current`);
    params.categorySlug = categorySlug;
  }

  if (searchQuery) {
    filters.push(`name match $searchPattern`);
    params.searchPattern = `${searchQuery}*`;
  }

  if (isPrice(extra.minPrice) && extra.minPrice > 0) {
    filters.push(`coalesce(discountPrice, price) >= $minPrice`);
    params.minPrice = extra.minPrice;
  }

  if (isPrice(extra.maxPrice)) {
    filters.push(`coalesce(discountPrice, price) <= $maxPrice`);
    params.maxPrice = extra.maxPrice;
  }

  if (extra.availability && extra.availability !== "all") {
    const clause = AVAILABILITY_FILTER[extra.availability];
    if (clause) filters.push(clause);
  }

  return { filter: filters.join(" && "), params };
};

export const getProductsCountQuery = (
  categorySlug?: string,
  searchQuery?: string,
  extra: ProductFilters = {},
): { query: string; params: ProductsQueryParams } => {
  const { filter, params } = buildProductFilters(
    categorySlug,
    searchQuery,
    extra,
  );
  return { query: `count(*[${filter}])`, params };
};

export const PriceBoundsQuery = groq`{
  "min": math::min(*[_type == "product" && defined(price)].("price": coalesce(discountPrice, price)).price),
  "max": math::max(*[_type == "product" && defined(price)].("price": coalesce(discountPrice, price)).price)
}`;

// All user input goes through GROQ $params, never string interpolation.
// Only server-controlled values shape the query text: the chosen filters, a whitelisted
// sort, and slice bounds (GROQ requires constant numbers there, so they are validated integers).
const toSliceIndex = (n: number) => {
  if (!Number.isSafeInteger(n) || n < 0) {
    throw new Error(`Invalid slice index: ${n}`);
  }
  return n;
};

export const getProductsQueries = (
  page: { start: number; end: number },
  categorySlug?: string,
  searchQuery?: string,
  sortByPrice?: "asc" | "desc",
  extra: ProductFilters = {},
): { query: string; params: ProductsQueryParams } => {
  const start = toSliceIndex(page.start);
  const end = toSliceIndex(page.end);
  const { filter, params } = buildProductFilters(
    categorySlug,
    searchQuery,
    extra,
  );

  // `extra.sort` wins; otherwise keep the old sortByPrice behaviour.
  const order =
    extra.sort && SORT_ORDER[extra.sort] ? SORT_ORDER[extra.sort]
    : sortByPrice === "asc" || sortByPrice === "desc" ?
      `coalesce(discountPrice, price) ${sortByPrice}`
    : `_createdAt desc`;

  const query = `*[${filter}] | order(${order}) [${start}...${end}] {
    _id,
    slug,
    name,
    image{
      asset -> {
        url
      }
    },
    categories[]->{
      _id,
      slug,
      name,
    },
    price,
    discountPrice,
    stock,
    size,
    "brandName": brand->name,
    "rating": math::avg(*[_type == "review" && product._ref == ^._id].rating),
    "reviewCount": count(*[_type == "review" && product._ref == ^._id]),
    "total": count(*[_type == "product"])
  }`;

  return { query, params };
};

export const TopSales = groq`*[_type == "product" && topSales == true]{
  _id,
    slug,
    name,
    image{
      asset -> {
        url
      }
    },
    categories[]->{
      _id,
      slug,
      name,
    },
    price,
    discountPrice,
    stock,
    size,
    "brandName": brand->name,
    "rating": math::avg(*[_type == "review" && product._ref == ^._id].rating),
    "reviewCount": count(*[_type == "review" && product._ref == ^._id]),
}
`;
export const getNewArrivalquery = groq`*[_type == "product" && newArrival == true]{
  _id,
    slug,
    name,
    image{
      asset -> {
        url
      }
    },
    categories[]->{
      _id,
      slug,
      name,
    },
    price,
    discountPrice,
    stock,
    size,
    "brandName": brand->name,
    "rating": math::avg(*[_type == "review" && product._ref == ^._id].rating),
    "reviewCount": count(*[_type == "review" && product._ref == ^._id]),
}
`;
export const getFeaturedProductQuery = groq`*[_type == "product" && featuredProduct == true]{
  _id,
    slug,
    name,
    image{
      asset -> {
        url
      }
    },
    categories[]->{
      _id,
      slug,
      name,
    },
    price,
    discountPrice,
    stock,
    size,
    "brandName": brand->name,
    "rating": math::avg(*[_type == "review" && product._ref == ^._id].rating),
    "reviewCount": count(*[_type == "review" && product._ref == ^._id]),
}
`;

export const TotalProductQuery = groq`
  count(*[_type == "product"])
`;

export const getProductBySlug = `
   *[_type == "product" && slug.current == $slug] | order(name asc)[0] 
  `;

export const getCategory = groq`*[_type == "category" ]{
  _id,
    name,
    "productCount": count(*[_type == "product" && ^._id in categories[]._ref]),
      slug{
        current
      },
          image{
      asset -> {
        url
      }
    },
  }`;
export const getBrandsQuery = groq`*[_type == "brands" ]{
  _id,
    name,
    "productCount": count(*[_type == "product" && brand._ref == ^._id]),
      slug{
        current
      },
          image{
      asset -> {
        url
      }
    },
  }`;

export const getCategoryBySlug = groq`
   *[_type == "category" && slug.current == $slug] | order(name asc)[0] 
  `;
export const getBrandsBySlug = groq`
   *[_type == "brands" && slug.current == $slug] | order(name asc)[0] 
  `;

export const getClientOrdersQuery = groq`
   *[_type == "order" && clerkUserId == $userId] | order(OrderDate desc) {
    ...,
    products[]{
     ...,
     product->
    }
   }
  `;
export const getProductsByCategorySlug = groq`
  *[
    _type == "product" &&
    $slug in categories[]->slug.current
  ] | order(_createdAt desc) {
    ...,
    discountPrice,
    "brandName": brand->name,
    "rating": math::avg(*[_type == "review" && product._ref == ^._id].rating),
    "reviewCount": count(*[_type == "review" && product._ref == ^._id])
  }
`;
export const getProductsByBrandSlug = groq`
  *[
    _type == "product" &&
    brand->slug.current == $slug
  ] | order(_createdAt desc) {
    ...,
    discountPrice,
    "brandName": brand->name,
    "rating": math::avg(*[_type == "review" && product._ref == ^._id].rating),
    "reviewCount": count(*[_type == "review" && product._ref == ^._id])
  }
`;

// Use with { pattern: `*${term.toLowerCase()}*` } as the $pattern param.
export const searchProductByName = groq`*[_type == "product" && (
    lower(name) match $pattern ||
    lower(brand->name) match $pattern ||
    lower(categories[]->name) match $pattern ||
    lower(description) match $pattern
  )] {
    _id,
    _createdAt,
    _updatedAt,
    _type,
    name,
    description,
    price,
    discountPrice,
    stock,
    topSales,
    slug,
    image,
    size,
    "brandName": brand->name,
    "rating": math::avg(*[_type == "review" && product._ref == ^._id].rating),
    "reviewCount": count(*[_type == "review" && product._ref == ^._id]),
    brand->{
      _id,
      name
    },
    categories[]->{
      _id,
      name
    }
  } | order(name asc)[0...50]`;

export const getProductWithReviewsQuery = groq`
  *[_type == "product" && slug.current == $slug][0]{
    name,
    image,

    "reviews": *[
      _type == "review" &&
      product._ref == ^._id
    ] | order(createdAt desc) {
      _id,
      rating,
      comment,
      userName,
      createdAt
    }
  }
`;

export const getReviewsWithProductQuery = groq`
  *[_type == "review"]
  | order(createdAt desc) {
    _id,
    rating,
    comment,
    userName,
    createdAt,

    product->{
      _id,
      name,
      slug,
      price,
      discountPrice,
      image
    }
  }
`;

// Review photos with their real size (for next/image) and a blur placeholder.
const REVIEW_IMAGES_PROJECTION = `"images": images[defined(asset)]{
  _key,
  "url": asset->url,
  "width": asset->metadata.dimensions.width,
  "height": asset->metadata.dimensions.height,
  "lqip": asset->metadata.lqip
}`;

// Everything the single-product page needs in one request.
export const getProductDetailQuery = groq`
  *[_type == "product" && slug.current == $slug][0]{
    _id,
    _type,
    name,
    slug,
    image,
    description,
    price,
    discountPrice,
    stock,
    size,
    "brand": brand->{ name, "slug": slug.current },
    "categories": categories[]->{ _id, name, "slug": slug.current },
    "categoryRefs": categories[]._ref,
    "reviews": *[_type == "review" && product._ref == ^._id] | order(createdAt desc){
      _id,
      rating,
      comment,
      userName,
      createdAt,
      ${REVIEW_IMAGES_PROJECTION}
    }
  }
`;

// Same-category products, with the fields ProductCard shows.
export const getSimilarProductsQuery = groq`
  *[_type == "product"
    && _id != $currentProductId
    && count(categories[@._ref in $categoryRefs]) > 0
  ] | order(_createdAt desc)[0...5]{
    ...,
    "brandName": brand->name,
    "rating": math::avg(*[_type == "review" && product._ref == ^._id].rating),
    "reviewCount": count(*[_type == "review" && product._ref == ^._id])
  }
`;

// Active bank accounts for the checkout payment step.
export const getBankAccountsQuery = groq`
  *[_type == "bankAccount" && isActive != false] | order(sortOrder asc, _createdAt asc){
    _id,
    accountName,
    bankName,
    accountNumber
  }
`;

// The single Store settings document (published version only).
export const getStoreSettingsQuery = groq`
  *[_id == "storeSettings"][0]{ doorstepDeliveryFee }
`;

// Home page hero banners: published, visible and with an image, in slider order.
// The read client has a token, so drafts would be visible without the drafts filter.
export const getBannersQuery = groq`
  *[_type == "banner"
    && !(_id in path("drafts.**"))
    && isActive != false
    && defined(image.asset)
  ] | order(coalesce(sortOrder, 0) asc, _createdAt desc)[0...10] {
    _id,
    title,
    description,
    "imageUrl": image.asset->url,
    "alt": image.alt,
    "hotspot": image.hotspot{ x, y }
  }
`;

// All orders for the admin screen (newest first).
export const getAllOrdersQuery = groq`
  *[_type == "order"] | order(coalesce(OrderDate, _createdAt) desc) {
    _id,
    _rev,
    _createdAt,
    orderNumber,
    OrderDate,
    status,
    totalPrice,
    deliveryFee,
    deliveryMethod,
    customerName,
    email,
    phone,
    address,
    clerkUserId,
    products[]{
      _key,
      quantity,
      product->{
        _id,
        name,
        slug,
        price,
        discountPrice,
        image
      }
    }
  }
`;

// Admin catalog & settings read queries.
const ADMIN_PRODUCT_FIELDS = `{
  _id,
  name,
  "slug": slug.current,
  price,
  discountPrice,
  stock,
  size,
  description,
  topSales,
  featuredProduct,
  newArrival,
  image,
  "brand": brand->{ _id, name },
  "categories": categories[]->{ _id, name }
}`;

const ADMIN_CATEGORY_FIELDS = `{
  _id,
  name,
  "slug": slug.current,
  image,
  "productCount": count(*[_type == "product" && ^._id in categories[]._ref])
}`;

const ADMIN_BRAND_FIELDS = `{
  _id,
  name,
  "slug": slug.current,
  image,
  "productCount": count(*[_type == "product" && brand._ref == ^._id])
}`;

export const getAdminProductsQuery = groq`
  *[_type == "product"] | order(_createdAt desc) ${ADMIN_PRODUCT_FIELDS}
`;

export const getAdminProductByIdQuery = groq`
  *[_type == "product" && _id == $id][0] ${ADMIN_PRODUCT_FIELDS}
`;

export const getAdminCategoriesQuery = groq`
  *[_type == "category"] | order(name asc) ${ADMIN_CATEGORY_FIELDS}
`;

export const getAdminCategoryByIdQuery = groq`
  *[_type == "category" && _id == $id][0] ${ADMIN_CATEGORY_FIELDS}
`;

export const getAdminBrandsQuery = groq`
  *[_type == "brands"] | order(name asc) ${ADMIN_BRAND_FIELDS}
`;

export const getAdminBrandByIdQuery = groq`
  *[_type == "brands" && _id == $id][0] ${ADMIN_BRAND_FIELDS}
`;

const ADMIN_BANNER_FIELDS = `{
  _id,
  title,
  description,
  image,
  "alt": image.alt,
  isActive,
  sortOrder
}`;

export const getAdminBannersQuery = groq`
  *[_type == "banner" && !(_id in path("drafts.**"))]
    | order(coalesce(sortOrder, 0) asc, _createdAt desc) ${ADMIN_BANNER_FIELDS}
`;

export const getAdminBannerByIdQuery = groq`
  *[_type == "banner" && _id == $id][0] ${ADMIN_BANNER_FIELDS}
`;

export const getAdminBankAccountsQuery = groq`
  *[_type == "bankAccount"] | order(sortOrder asc, _createdAt asc) {
    _id,
    accountName,
    bankName,
    accountNumber,
    isActive,
    sortOrder
  }
`;

export const getAdminReviewsQuery = groq`
  *[_type == "review"] | order(createdAt desc) {
    _id,
    rating,
    comment,
    userName,
    userId,
    createdAt,
    ${REVIEW_IMAGES_PROJECTION},
    "product": product->{
      _id,
      name,
      "slug": slug.current,
      image
    }
  }
`;

// ── Admin assistant (Content Agent) ─────────────────────────────────────────
// Run these with the `raw` perspective so drafts and published docs are both
// visible. `$types` is a fixed whitelist from src/lib/admin-agent.ts.

/** Pending drafts (newest first) for the Publish dialog. */
export const getAgentDraftsQuery = groq`
  *[_id in path("drafts.**") && _type in $types]
    | order(_updatedAt desc)[0...100] {
      "id": string::split(_id, "drafts.")[1],
      "type": _type,
      "title": coalesce(name, "Untitled"),
      "updatedAt": _updatedAt,
      "isNew": count(*[_id == string::split(^._id, "drafts.")[1]]) == 0
    }
`;

/** Full drafts to validate right before publishing. */
export const getAgentDraftsByIdsQuery = groq`
  *[_id in $draftIds && _type in $types] {
    _id,
    _rev,
    _type,
    name,
    "slug": slug.current,
    price,
    discountPrice,
    stock,
    "imageRef": image.asset._ref,
    "categoryCount": count(categories),
    "brandRef": brand._ref,
    "isNew": count(*[_id == string::split(^._id, "drafts.")[1]]) == 0
  }
`;

/**
 * Sales data for the admin assistant: units per product from non-cancelled
 * orders since $since. Only product refs and quantities, no customer details.
 */
export const getAgentSalesQuery = groq`{
  "lines": *[
    _type == "order" && status != "cancelled" && OrderDate >= $since
  ].products[]{ "id": product._ref, quantity },
  "products": *[_type == "product" && !(_id in path("drafts.**"))]{
    _id,
    name,
    stock,
    "categories": categories[]->{ _id, name }
  }
}`;

/** Review summary per reviewed product, plus the latest reviews, for the admin assistant. */
export const getAgentReviewsQuery = groq`{
  "products": *[
    _type == "product" && !(_id in path("drafts.**")) &&
    count(*[_type == "review" && product._ref == ^._id]) > 0
  ]{
    _id,
    name,
    "rating": math::avg(*[_type == "review" && product._ref == ^._id].rating),
    "reviewCount": count(*[_type == "review" && product._ref == ^._id])
  },
  "recent": *[_type == "review"] | order(coalesce(createdAt, _createdAt) desc)[0...20]{
    "product": product->name,
    rating,
    comment,
    "createdAt": coalesce(createdAt, _createdAt)
  }
}`;
