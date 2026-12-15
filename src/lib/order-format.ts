export const ORDER_STATUS_VALUES = [
  "pending",
  "Paid",
  "delivered",
  "cancelled",
] as const;

export type OrderStatusValue = (typeof ORDER_STATUS_VALUES)[number];

export type StatusKey = "pending" | "paid" | "delivered" | "cancelled";

export const ORDER_STATUS_OPTIONS: {
  key: StatusKey;
  value: OrderStatusValue;
  label: string;
}[] = [
  { key: "pending", value: "pending", label: "Pending" },
  { key: "paid", value: "Paid", label: "Paid" },
  { key: "delivered", value: "delivered", label: "Delivered" },
  { key: "cancelled", value: "cancelled", label: "Cancelled" },
];

export const STATUS_STYLES: Record<
  StatusKey,
  { label: string; value: OrderStatusValue; pill: string; dot: string }
> = {
  pending: {
    label: "Pending",
    value: "pending",
    pill: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
  },
  paid: {
    label: "Paid",
    value: "Paid",
    pill: "bg-sky-50 text-sky-700 ring-sky-200",
    dot: "bg-sky-500",
  },
  delivered: {
    label: "Delivered",
    value: "delivered",
    pill: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  cancelled: {
    label: "Cancelled",
    value: "cancelled",
    pill: "bg-red-50 text-red-700 ring-red-200",
    dot: "bg-red-500",
  },
};

/** Normalises Sanity's order status (note: "Paid" is capitalised in schema). */
export const statusKey = (status?: string | null): StatusKey | null => {
  const key = (status ?? "").toLowerCase();
  return key in STATUS_STYLES ? (key as StatusKey) : null;
};

/** Maps a stored status string to the exact Sanity schema enum value. */
export const normalizeOrderStatus = (
  status?: string | null,
): OrderStatusValue => {
  const key = statusKey(status);
  return key ? STATUS_STYLES[key].value : "pending";
};

export const formatOrderDate = (date?: string | null) =>
  date ?
    new Date(date).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  : "—";

export const formatOrderTime = (date?: string | null) =>
  date ?
    new Date(date).toLocaleTimeString("en-NG", {
      hour: "numeric",
      minute: "2-digit",
    })
  : "";

export const formatNaira = (amount?: number | null) =>
  `₦${(amount ?? 0).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;

export const shortOrderId = (orderNumber?: string | null) =>
  (orderNumber ?? "").slice(0, 8).toUpperCase() || "—";

export const countOrderItems = (
  products?: { quantity?: number | null }[] | null,
) => (products ?? []).reduce((sum, item) => sum + (item.quantity ?? 0), 0);
