import type { SanityImageSource } from "@sanity/image-url/lib/types/types";
import type { AdminOrder } from "./admin-orders";
import type { ReviewImage } from "./api";

export type AdminProduct = {
  _id: string;
  name: string | null;
  slug: string | null;
  price: number | null;
  discountPrice?: number | null;
  stock: number | null;
  size: string | null;
  description: string | null;
  topSales: boolean | null;
  featuredProduct: boolean | null;
  newArrival: boolean | null;
  image: SanityImageSource | null;
  previewImageUrl?: string | null;
  brand: { _id: string; name: string | null } | null;
  categories: { _id: string; name: string | null }[] | null;
};

export type AdminTaxonomyItem = {
  _id: string;
  name: string | null;
  slug: string | null;
  image: SanityImageSource | null;
  previewImageUrl?: string | null;
  productCount: number;
};

export type AdminBankAccount = {
  _id: string;
  accountName: string | null;
  bankName: string | null;
  accountNumber: string | null;
  isActive: boolean | null;
  sortOrder: number | null;
};

export type AdminBanner = {
  _id: string;
  title: string | null;
  description: string | null;
  image: SanityImageSource | null;
  alt: string | null;
  isActive: boolean | null;
  sortOrder: number | null;
};

export type AdminReview = {
  _id: string;
  rating: number | null;
  comment: string | null;
  userName: string | null;
  userId: string | null;
  createdAt: string | null;
  images: ReviewImage[] | null;
  product: {
    _id: string;
    name: string | null;
    slug: string | null;
    image: SanityImageSource | null;
  } | null;
};

export type AdminStudioData = {
  orders: AdminOrder[];
  products: AdminProduct[];
  categories: AdminTaxonomyItem[];
  brands: AdminTaxonomyItem[];
  bankAccounts: AdminBankAccount[];
  banners: AdminBanner[];
  doorstepDeliveryFee: number;
  reviews: AdminReview[];
};

/** Generates a URL-safe slug matching Sanity's default slugify behaviour. */
export const toSlug = (value: string, maxLength = 96): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, maxLength);
