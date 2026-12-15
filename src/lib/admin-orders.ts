import "server-only";
import type { SanityImageSource } from "@sanity/image-url/lib/types/types";
import backClient from "./backendClient";
import { getAllOrdersQuery } from "./sanityQueries";

export type AdminOrderLine = {
  _key: string;
  quantity: number | null;
  product: {
    _id: string;
    name: string | null;
    slug: { current?: string | null } | null;
    price: number | null;
    discountPrice?: number | null;
    image: SanityImageSource | null;
  } | null;
};

export type AdminOrder = {
  _id: string;
  _rev: string;
  _createdAt: string;
  orderNumber: string | null;
  OrderDate: string | null;
  status: string | null;
  totalPrice: number | null;
  deliveryFee: number | null;
  deliveryMethod: "doorstep" | "pickup" | null;
  customerName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  clerkUserId: string | null;
  products: AdminOrderLine[] | null;
};

/**
 * Fetches all storefront orders from Sanity (CDN bypassed) for the admin view.
 */
export async function getAdminOrders(): Promise<AdminOrder[]> {
  return backClient.fetch<AdminOrder[]>(getAllOrdersQuery);
}
