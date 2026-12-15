import "server-only";
import backClient from "./backendClient";
import { getAdminOrders } from "./admin-orders";
import type {
  AdminBankAccount,
  AdminBanner,
  AdminProduct,
  AdminReview,
  AdminStudioData,
  AdminTaxonomyItem,
} from "./admin-types";
import { resolveDoorstepFee } from "./delivery";
import {
  getAdminBankAccountsQuery,
  getAdminBannersQuery,
  getAdminBrandsQuery,
  getAdminCategoriesQuery,
  getAdminProductsQuery,
  getAdminReviewsQuery,
  getStoreSettingsQuery,
} from "./sanityQueries";

/**
 * Fetches all admin studio datasets in parallel using the server-only uncached client.
 */
export async function getAdminStudioData(): Promise<AdminStudioData> {
  const [
    orders,
    products,
    categories,
    brands,
    bankAccounts,
    banners,
    settings,
    reviews,
  ] = await Promise.all([
    getAdminOrders(),
    backClient.fetch<AdminProduct[]>(getAdminProductsQuery),
    backClient.fetch<AdminTaxonomyItem[]>(getAdminCategoriesQuery),
    backClient.fetch<AdminTaxonomyItem[]>(getAdminBrandsQuery),
    backClient.fetch<AdminBankAccount[]>(getAdminBankAccountsQuery),
    backClient.fetch<AdminBanner[]>(getAdminBannersQuery),
    backClient.fetch<{ doorstepDeliveryFee?: number } | null>(
      getStoreSettingsQuery,
    ),
    backClient.fetch<AdminReview[]>(getAdminReviewsQuery),
  ]);

  return {
    orders: orders ?? [],
    products: products ?? [],
    categories: categories ?? [],
    brands: brands ?? [],
    bankAccounts: bankAccounts ?? [],
    banners: banners ?? [],
    doorstepDeliveryFee: resolveDoorstepFee(settings?.doorstepDeliveryFee),
    reviews: reviews ?? [],
  };
}
