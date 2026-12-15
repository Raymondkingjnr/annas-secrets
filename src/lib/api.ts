import { Product, Category, Review } from "../../sanity.types";
import { client } from "./sanity";
import type { CardProduct } from "@/components/product-card";
import * as queries from "./sanityQueries";
import { resolveDoorstepFee } from "./delivery";
// import { Category } from "@/modals/products";

export type ProductWithReviews = Product & {
  reviews: {
    _id: string;
    rating: number;
    comment: string;
    userName: string;
    createdAt: string;
  }[];
};

export async function getProducts(
  page: number = 1,
  pageSize: number = 3,
  categorySlug?: string,
  searchQuery?: string,
  sortByPrice?: "asc" | "desc",
  filters: queries.ProductFilters = {},
) {
  const safePage = Number.isInteger(page) && page > 0 ? page : 1;
  const safeSize = Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 3;
  const start = (safePage - 1) * safeSize;
  const end = start + safeSize;

  const { query, params } = queries.getProductsQueries(
    { start, end },
    categorySlug,
    searchQuery,
    sortByPrice,
    filters,
  );

  const result = await client.fetch<CardProduct[]>(query, params, {
    cache: "no-cache",
  });

  return result;
}

// Number of products matching the same filters as getProducts (for pagination).
export async function getProductsCount(
  categorySlug?: string,
  searchQuery?: string,
  filters: queries.ProductFilters = {},
) {
  const { query, params } = queries.getProductsCountQuery(
    categorySlug,
    searchQuery,
    filters,
  );
  return client.fetch<number>(query, params, { cache: "no-cache" });
}

export type PriceBounds = { min: number | null; max: number | null };

export async function getPriceBounds() {
  return client.fetch<PriceBounds>(
    queries.PriceBoundsQuery,
    {},
    { cache: "no-cache" },
  );
}

export async function getSimilarProducts(
  categoryRefs: string[],
  currentProductId: string,
) {
  return client.fetch<CardProduct[]>(
    queries.getSimilarProductsQuery,
    { categoryRefs, currentProductId },
    { cache: "no-cache" },
  );
}

export type ReviewImage = {
  _key: string;
  url: string;
  width: number | null;
  height: number | null;
  lqip: string | null;
};

export type ProductDetailReview = {
  _id: string;
  rating: number | null;
  comment: string | null;
  userName: string | null;
  createdAt: string | null;
  images: ReviewImage[] | null;
};

export type ProductDetail = {
  _id: string;
  _type: "product";
  name: string | null;
  slug: Product["slug"] | null;
  image: Product["image"] | null;
  description: string | null;
  price: number | null;
  discountPrice?: number | null;
  stock: number | null;
  size?: string | null;
  brand: { name: string | null; slug: string | null } | null;
  categories:
    { _id: string; name: string | null; slug: string | null }[] | null;
  categoryRefs: string[] | null;
  reviews: ProductDetailReview[];
};

export async function getProductDetail(slug: string) {
  return client.fetch<ProductDetail | null>(
    queries.getProductDetailQuery,
    { slug },
    { cache: "no-cache" },
  );
}

export async function getTopSales() {
  const result = await client.fetch<Product[]>(
    queries.TopSales,
    {},
    { cache: "no-cache" },
  );
  return result;
}
export async function getNewArrivalProduct() {
  const result = await client.fetch<Product[]>(
    queries.getNewArrivalquery,
    {},
    { cache: "no-cache" },
  );
  return result;
}
export async function getFeaturedProduct() {
  const result = await client.fetch<Product[]>(
    queries.getFeaturedProductQuery,
    {},
    { cache: "no-cache" },
  );
  return result;
}

export async function getCategory() {
  const result = await client.fetch<Category[]>(
    queries.getCategory,
    {},
    { cache: "no-cache" },
  );
  return result;
}
export async function getBrands() {
  const result = await client.fetch<Category[]>(
    queries.getBrandsQuery,
    {},
    { cache: "no-cache" },
  );
  return result;
}

export async function getSingleCategory(slug: string) {
  const result = await client.fetch<Category>(
    queries.getCategoryBySlug,
    { slug },
    { cache: "no-cache" },
  );
  return result;
}
export async function getSingleBrand(slug: string) {
  const result = await client.fetch<Category>(
    queries.getBrandsBySlug,
    { slug },
    { cache: "no-cache" },
  );
  return result;
}

export async function getProductsByCategory(slug: string) {
  return client.fetch(
    queries.getProductsByCategorySlug,
    { slug },
    { cache: "no-cache" },
  );
}
export async function getProductsByBrand(slug: string) {
  return client.fetch(
    queries.getProductsByBrandSlug,
    { slug },
    { cache: "no-cache" },
  );
}

export async function getSearchedProduct(searchParams: string) {
  if (!searchParams || !searchParams.trim()) return [];

  try {
    const result = await client.fetch<Product[]>(
      queries.searchProductByName,
      { pattern: `*${searchParams.trim().toLowerCase()}*` },
      { cache: "no-cache" },
    );
    return result;
  } catch (error) {
    console.error("Error fetching searched products:", error);
    throw error;
  }
}

export async function getSingleProduct(slug: string) {
  const result = await client.fetch<Product>(
    queries.getProductBySlug,
    { slug },
    { cache: "no-cache" },
  );
  return result;
}

export async function getTotalProducts() {
  const total = await client.fetch<number>(
    queries.TotalProductQuery,
    {},
    { cache: "no-cache" },
  );
  return total;
}

export async function getClientOrder(userId: string) {
  const orders = await client.fetch<IOrderHistory[]>(
    queries.getClientOrdersQuery,
    { userId },
    { cache: "no-cache" },
  );

  return orders;
}

export async function getSingleProductWithReviews(slug: string) {
  const result = await client.fetch<ProductWithReviews>(
    queries.getProductWithReviewsQuery,
    { slug },
    { cache: "no-cache" },
  );

  return result;
}

export async function getReviewsWithProduct() {
  return client.fetch<Review[]>(
    queries.getReviewsWithProductQuery,
    {},
    { cache: "no-cache" },
  );
}

export type BankAccount = {
  _id: string;
  accountName: string | null;
  bankName: string | null;
  accountNumber: string | null;
};

export async function getBankAccounts() {
  return client.fetch<BankAccount[]>(
    queries.getBankAccountsQuery,
    {},
    { cache: "no-cache" },
  );
}

export type HeroBanner = {
  _id: string;
  title: string | null;
  description: string | null;
  imageUrl: string;
  alt: string | null;
  hotspot: { x: number | null; y: number | null } | null;
};

// Visible home page hero banners, in slider order.
export async function getBanners() {
  const banners = await client.fetch<HeroBanner[]>(
    queries.getBannersQuery,
    {},
    { cache: "no-cache" },
  );
  return banners ?? [];
}

// Doorstep delivery fee from Sanity → Store settings.
export async function getDeliveryFee() {
  const settings = await client.fetch<{ doorstepDeliveryFee?: number } | null>(
    queries.getStoreSettingsQuery,
    {},
    { cache: "no-cache" },
  );
  return resolveDoorstepFee(settings?.doorstepDeliveryFee);
}
