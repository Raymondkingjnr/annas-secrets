"use client";

import React from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  AlertCircle,
  ChevronDown,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  Store,
  Truck,
  X,
} from "lucide-react";
import type { AdminOrder } from "@/lib/admin-orders";
import {
  ORDER_STATUS_OPTIONS,
  type OrderStatusValue,
  type StatusKey,
  countOrderItems,
  formatNaira,
  formatOrderDate,
  formatOrderTime,
  normalizeOrderStatus,
  shortOrderId,
  statusKey,
} from "@/lib/order-format";
import { cn } from "@/lib/utils";
import ShopPagination from "@/components/shop-pagination";
import UiFilterSelect, {
  type UiFilterSelectOption,
} from "@/components/ui-filter-select";
import {
  CopyOrderNumber,
  ProductThumb,
  StatusPill,
} from "@/components/order-shared";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PAGE_SIZE = 10;

type StatusFilter = "all" | StatusKey;
type DeliveryFilter = "all" | "doorstep" | "pickup";

const STATUS_SELECT_OPTIONS: UiFilterSelectOption<OrderStatusValue>[] =
  ORDER_STATUS_OPTIONS.map((opt) => ({
    value: opt.value,
    label: opt.label,
  }));

const DELIVERY_FILTER_OPTIONS: UiFilterSelectOption<DeliveryFilter>[] = [
  { value: "all", label: "All delivery methods" },
  { value: "doorstep", label: "Doorstep delivery" },
  { value: "pickup", label: "Self pickup" },
];

/* ------------------------------------------------------------------ */
/* Shared sub-components                                               */
/* ------------------------------------------------------------------ */

const DeliveryBadge = ({
  method,
}: {
  method?: "doorstep" | "pickup" | null;
}) => {
  const isPickup = method === "pickup";
  return (
    <span className="inline-flex items-center gap-1 rounded-[6px] border border-line-light bg-cream-page px-2 py-0.5 text-[11px] font-medium text-ink">
      {isPickup ?
        <Store className="h-3 w-3 text-brand" aria-hidden />
      : <Truck className="h-3 w-3 text-brand" aria-hidden />}
      {isPickup ? "Self pickup" : "Doorstep"}
    </span>
  );
};

const StatusSelect = ({
  order,
  updating,
  onChange,
}: {
  order: AdminOrder;
  updating: boolean;
  onChange: (order: AdminOrder, next: OrderStatusValue) => void;
}) => {
  const currentValue = normalizeOrderStatus(order.status);
  return (
    <div className="relative inline-flex items-center gap-1.5">
      <UiFilterSelect
        value={currentValue}
        onChange={(next) => onChange(order, next)}
        options={STATUS_SELECT_OPTIONS}
        label={`Order #${shortOrderId(order.orderNumber)} status`}
        disabled={updating}
        className="h-8 min-w-[122px] text-[12px] font-semibold"
      />
      {updating && (
        <Loader2
          className="h-3.5 w-3.5 shrink-0 animate-spin text-brand"
          aria-label="Saving status"
        />
      )}
    </div>
  );
};

const AdminOrderDetailsPanel = ({ order }: { order: AdminOrder }) => {
  const items = order.products ?? [];
  const deliveryFee = order.deliveryFee ?? 0;
  const subtotal = Math.max((order.totalPrice ?? 0) - deliveryFee, 0);
  const isPickup = order.deliveryMethod === "pickup";

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      {/* Line items */}
      <div className="min-w-0">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-light">
          Items ({countOrderItems(items)})
        </p>
        <ul className="divide-y divide-line-light overflow-hidden rounded-brand-md border border-line bg-white">
          {items.length === 0 && (
            <li className="p-4 text-[13px] text-ink-light">
              No items recorded on this order.
            </li>
          )}
          {items.map((item) => {
            const product = item.product;
            const slug = product?.slug?.current;
            const name = product?.name ?? "Product no longer available";
            const price =
              (
                typeof product?.discountPrice === "number" &&
                product.discountPrice < (product.price ?? 0)
              ) ?
                product.discountPrice
              : (product?.price ?? 0);
            const qty = item.quantity ?? 0;

            return (
              <li
                key={item._key}
                className="flex items-center gap-3 p-3 md:gap-4"
              >
                <ProductThumb item={item} size="sm" />
                <div className="min-w-0 flex-1">
                  {slug ?
                    <Link
                      href={`/product/${slug}`}
                      className="line-clamp-2 text-[13px] font-semibold capitalize text-ink-dark hover:text-brand"
                    >
                      {name}
                    </Link>
                  : <p className="line-clamp-2 text-[13px] font-semibold text-ink-light">
                      {name}
                    </p>
                  }
                  <p className="mt-0.5 text-[12px] text-ink-light">
                    {qty} × {formatNaira(price)}
                  </p>
                </div>
                <p className="shrink-0 text-[13px] font-bold text-ink-dark">
                  {formatNaira(price * qty)}
                </p>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Customer, delivery, totals & references */}
      <aside className="min-w-0 space-y-3">
        <section className="rounded-brand-md border border-line bg-white p-4">
          <h3 className="text-[12px] font-bold uppercase tracking-wide text-ink-light">
            Customer &amp; delivery
          </h3>
          <div className="mt-2.5 space-y-2 text-[12px] text-ink">
            <p className="break-words text-[13px] font-semibold text-ink-dark">
              {order.customerName?.trim() || "Unnamed customer"}
            </p>
            {order.email && (
              <p className="flex items-start gap-2 break-all">
                <Mail
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-light"
                  aria-hidden
                />
                <span>{order.email}</span>
              </p>
            )}
            {order.phone && (
              <p className="flex items-center gap-2">
                <Phone
                  className="h-3.5 w-3.5 shrink-0 text-ink-light"
                  aria-hidden
                />
                <span>{order.phone}</span>
              </p>
            )}
            <p className="flex items-start gap-2">
              <MapPin
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-light"
                aria-hidden
              />
              <span className="break-words">
                {isPickup ?
                  order.address || "Self pickup at store"
                : order.address || "No delivery address recorded"}
              </span>
            </p>
          </div>
        </section>

        <section className="rounded-brand-md border border-line bg-white p-4">
          <h3 className="text-[12px] font-bold uppercase tracking-wide text-ink-light">
            Totals &amp; reference
          </h3>
          <dl className="mt-2.5 space-y-1.5 text-[12px]">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-light">Subtotal</dt>
              <dd className="text-ink-dark">{formatNaira(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-light">
                Delivery ({isPickup ? "pickup" : "doorstep"})
              </dt>
              <dd className="text-ink-dark">
                {deliveryFee > 0 ? formatNaira(deliveryFee) : "Free"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-line-light pt-1.5 text-[13px]">
              <dt className="font-bold text-ink-dark">Total</dt>
              <dd className="font-bold text-ink-dark">
                {formatNaira(order.totalPrice)}
              </dd>
            </div>
          </dl>

          {order.orderNumber && (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-line-light pt-2.5 text-[11px] text-ink-light">
              <span className="truncate font-mono" title={order.orderNumber}>
                Ref: {order.orderNumber}
              </span>
              <CopyOrderNumber
                value={order.orderNumber}
                label="full order reference"
              />
            </div>
          )}
        </section>
      </aside>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Main Admin Orders Component                                         */
/* ------------------------------------------------------------------ */

export default function AdminOrders({
  initialOrders,
  embedded = false,
  onOrdersChange,
}: {
  initialOrders: AdminOrder[];
  embedded?: boolean;
  onOrdersChange?: (orders: AdminOrder[]) => void;
}) {
  const [orders, setOrders] = React.useState<AdminOrder[]>(initialOrders);
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [deliveryFilter, setDeliveryFilter] =
    React.useState<DeliveryFilter>("all");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [expandedId, setExpandedId] = React.useState<string | null>(
    initialOrders[0]?._id ?? null,
  );
  const [updatingIds, setUpdatingIds] = React.useState<Record<string, boolean>>(
    {},
  );
  const [refreshing, setRefreshing] = React.useState(false);
  const [errorBanner, setErrorBanner] = React.useState<string | null>(null);

  const topRef = React.useRef<HTMLDivElement>(null);

  const counts = React.useMemo(() => {
    const map: Record<StatusFilter, number> = {
      all: orders.length,
      pending: 0,
      paid: 0,
      delivered: 0,
      cancelled: 0,
    };
    let activeRevenue = 0;

    for (const order of orders) {
      const key = statusKey(order.status);
      if (key) map[key] += 1;
      if (key !== "cancelled") {
        activeRevenue += order.totalPrice ?? 0;
      }
    }

    return { ...map, activeRevenue };
  }, [orders]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase().replace(/^#/, "");
    return orders.filter((order) => {
      if (statusFilter !== "all" && statusKey(order.status) !== statusFilter) {
        return false;
      }
      if (deliveryFilter !== "all") {
        const method = order.deliveryMethod ?? "doorstep";
        if (method !== deliveryFilter) return false;
      }
      if (!q) return true;

      const haystack = [
        order.orderNumber,
        shortOrderId(order.orderNumber),
        order.customerName,
        order.email,
        order.phone,
        order.address,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [orders, statusFilter, deliveryFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const changePage = (next: number) => {
    setPage(Math.min(Math.max(next, 1), totalPages));
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const clearFilters = () => {
    setStatusFilter("all");
    setDeliveryFilter("all");
    setSearch("");
    setPage(1);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setErrorBanner(null);
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      const data = (await res.json()) as {
        success?: boolean;
        orders?: AdminOrder[];
        error?: string;
      };
      if (!res.ok || !data.success || !data.orders) {
        throw new Error(data.error || "Unable to refresh orders");
      }
      setOrders(data.orders);
      onOrdersChange?.(data.orders);
      toast.success("Orders refreshed");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to refresh orders";
      setErrorBanner(message);
      toast.error(message);
    } finally {
      setRefreshing(false);
    }
  };

  const handleStatusChange = async (
    order: AdminOrder,
    nextStatus: OrderStatusValue,
  ) => {
    if (normalizeOrderStatus(order.status) === nextStatus) return;

    setUpdatingIds((prev) => ({ ...prev, [order._id]: true }));
    setErrorBanner(null);

    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order._id,
          status: nextStatus,
          rev: order._rev,
        }),
      });

      const data = (await res.json()) as {
        success?: boolean;
        order?: { _id: string; _rev: string; status: string };
        error?: string;
      };

      if (!res.ok || !data.success || !data.order) {
        throw new Error(data.error || "Failed to update order status");
      }

      setOrders((prev) => {
        const next = prev.map((row) =>
          row._id === order._id ?
            {
              ...row,
              _rev: data.order!._rev,
              status: data.order!.status,
            }
          : row,
        );
        onOrdersChange?.(next);
        return next;
      });
      toast.success(
        `Order #${shortOrderId(order.orderNumber)} marked ${nextStatus}`,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to update order status";
      setErrorBanner(message);
      toast.error(message);
    } finally {
      setUpdatingIds((prev) => {
        const next = { ...prev };
        delete next[order._id];
        return next;
      });
    }
  };

  const toggleExpand = (id: string) =>
    setExpandedId((prev) => (prev === id ? null : id));

  const filterTabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: counts.all },
    { id: "pending", label: "Pending", count: counts.pending },
    { id: "paid", label: "Paid", count: counts.paid },
    { id: "delivered", label: "Delivered", count: counts.delivered },
    { id: "cancelled", label: "Cancelled", count: counts.cancelled },
  ];

  const hasActiveFilters =
    statusFilter !== "all" ||
    deliveryFilter !== "all" ||
    search.trim().length > 0;

  return (
    <div ref={topRef} className="scroll-mt-32">
      {/* Header */}
      {embedded ?
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink-dark md:text-xl">
              Customer orders
            </h2>
            <p className="text-[12px] text-ink-light">
              Live from Sanity. Status updates save directly.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-line bg-white px-3.5 text-[12px] font-semibold text-ink-dark transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-60"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
              aria-hidden
            />
            {refreshing ? "Refreshing..." : "Refresh orders"}
          </button>
        </div>
      : <>
          <div className="mb-6 flex flex-col gap-4 border-b border-line pb-5 md:flex-row md:items-end md:justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
                Storefront Admin
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-dark md:text-3xl">
                Orders
              </h1>
              <p className="mt-1 text-[13px] text-ink-light">
                Review customer orders, inspect line items, and update
                fulfillment statuses.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-line bg-white px-3.5 text-[12px] font-semibold text-ink-dark transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-60"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
                  aria-hidden
                />
                {refreshing ? "Refreshing..." : "Refresh"}
              </button>

              <Link
                href="/studio"
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-brand px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                Sanity Studio
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          </div>

          <div className="mb-6 flex items-start gap-2.5 rounded-brand-md border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-[12px] text-amber-900">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden
            />
            <p className="min-w-0">
              <span className="font-semibold">Temporary access mode:</span> any
              signed-in Clerk user can currently access this page and update
              order statuses. Restrict to admin roles before production.
            </p>
          </div>
        </>
      }

      {/* KPI cards */}
      <section
        aria-label="Order summary"
        className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
      >
        <div className="rounded-brand-md border border-line bg-white p-4 shadow-brand-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-light">
            Total orders
          </p>
          <p className="mt-1.5 text-2xl font-bold text-ink-dark">
            {counts.all}
          </p>
        </div>
        <div className="rounded-brand-md border border-line bg-white p-4 shadow-brand-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
            Pending confirmation
          </p>
          <p className="mt-1.5 text-2xl font-bold text-ink-dark">
            {counts.pending}
          </p>
        </div>
        <div className="rounded-brand-md border border-line bg-white p-4 shadow-brand-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-700">
            Paid / to fulfill
          </p>
          <p className="mt-1.5 text-2xl font-bold text-ink-dark">
            {counts.paid}
          </p>
        </div>
        <div className="rounded-brand-md border border-line bg-white p-4 shadow-brand-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-light">
            Active revenue
          </p>
          <p className="mt-1.5 truncate text-xl font-bold text-ink-dark md:text-2xl">
            {formatNaira(counts.activeRevenue)}
          </p>
        </div>
      </section>

      {/* Filters & Search */}
      <section
        aria-label="Filter orders"
        className="mb-5 space-y-3 rounded-brand-md border border-line bg-white p-3.5 md:p-4"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                aria-pressed={active}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-brand-pill px-3 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  active ?
                    "bg-brand text-white"
                  : "border border-line bg-cream-page text-ink hover:border-brand hover:text-brand",
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                    active ?
                      "bg-white/20 text-white"
                    : "bg-cream-card text-ink-dark",
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light"
              aria-hidden
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search order #, customer name, email, or phone..."
              aria-label="Search orders"
              className="h-9 w-full rounded-[8px] border border-line bg-cream-page/60 pl-9 pr-8 text-[13px] text-ink-dark placeholder:text-ink-light focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-light hover:text-ink-dark"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <UiFilterSelect
              id="admin-delivery-filter"
              value={deliveryFilter}
              onChange={(next) => {
                setDeliveryFilter(next);
                setPage(1);
              }}
              options={DELIVERY_FILTER_OPTIONS}
              label="Filter by delivery method"
              align="end"
              className="text-[12px] font-semibold"
            />

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-9 shrink-0 rounded-[8px] border border-line bg-white px-3 text-[12px] font-semibold text-brand transition-colors hover:bg-brand-subtle"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Error banner */}
      {errorBanner && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 rounded-brand-md border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            aria-label="Dismiss error"
            className="rounded p-1 text-red-700 hover:bg-red-100"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}

      {/* Empty states */}
      {orders.length === 0 ?
        <div className="flex flex-col items-center rounded-brand-lg border border-line bg-white px-6 py-16 text-center">
          <Package className="h-8 w-8 text-ink-light" aria-hidden />
          <h2 className="mt-3 text-[16px] font-semibold text-ink-dark">
            No orders yet
          </h2>
          <p className="mt-1 max-w-sm text-[13px] text-ink-light">
            Orders placed by customers at checkout will appear here for
            confirmation and fulfillment.
          </p>
        </div>
      : filtered.length === 0 ?
        <div className="flex flex-col items-center rounded-brand-lg border border-line bg-white px-6 py-16 text-center">
          <Search className="h-8 w-8 text-ink-light" aria-hidden />
          <h2 className="mt-3 text-[16px] font-semibold text-ink-dark">
            No matching orders
          </h2>
          <p className="mt-1 text-[13px] text-ink-light">
            Try clearing your search or switching the status filter.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-brand-pill bg-brand px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            Clear filters
          </button>
        </div>
      : <>
          {/* Mobile / Tablet cards (< lg) */}
          <div className="space-y-3 lg:hidden">
            {visible.map((order) => {
              const isOpen = expandedId === order._id;
              const isUpdating = Boolean(updatingIds[order._id]);
              const count = countOrderItems(order.products);

              return (
                <article
                  key={order._id}
                  className="overflow-hidden rounded-brand-md border border-line bg-white shadow-brand-sm"
                >
                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[14px] font-bold text-ink-dark">
                            #{shortOrderId(order.orderNumber)}
                          </span>
                          {order.orderNumber && (
                            <CopyOrderNumber value={order.orderNumber} />
                          )}
                          <StatusPill status={order.status} />
                        </div>
                        <p className="mt-0.5 text-[11px] text-ink-light">
                          {formatOrderDate(order.OrderDate)}
                          {order.OrderDate &&
                            ` · ${formatOrderTime(order.OrderDate)}`}
                        </p>
                      </div>
                      <p className="shrink-0 text-[15px] font-bold text-ink-dark">
                        {formatNaira(order.totalPrice)}
                      </p>
                    </div>

                    <div className="min-w-0 space-y-1 text-[12px]">
                      <p className="truncate font-semibold text-ink-dark">
                        {order.customerName?.trim() || "Unnamed customer"}
                      </p>
                      {order.email && (
                        <p className="truncate text-ink-light">{order.email}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <DeliveryBadge method={order.deliveryMethod} />
                        <span className="text-ink-light">
                          {count} {count === 1 ? "item" : "items"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-light pt-3">
                      <StatusSelect
                        order={order}
                        updating={isUpdating}
                        onChange={handleStatusChange}
                      />

                      <button
                        type="button"
                        onClick={() => toggleExpand(order._id)}
                        aria-expanded={isOpen}
                        className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-line bg-white px-2.5 text-[12px] font-semibold text-ink-dark hover:border-brand hover:text-brand"
                      >
                        {isOpen ? "Hide" : "Details"}
                        <ChevronDown
                          className={cn(
                            "h-3.5 w-3.5 transition-transform duration-200",
                            isOpen && "rotate-180",
                          )}
                          aria-hidden
                        />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-line-light bg-cream-page/60 p-4">
                      <AdminOrderDetailsPanel order={order} />
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Desktop table (lg+) */}
          <div className="hidden overflow-hidden rounded-brand-md border border-line bg-white shadow-brand-sm lg:block">
            <Table>
              <TableHeader className="bg-cream-page">
                <TableRow className="border-line hover:bg-cream-page">
                  <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-ink-light">
                    Order
                  </TableHead>
                  <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-ink-light">
                    Customer
                  </TableHead>
                  <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-ink-light">
                    Fulfillment
                  </TableHead>
                  <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-ink-light">
                    Total
                  </TableHead>
                  <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-ink-light">
                    Status
                  </TableHead>
                  <TableHead className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wide text-ink-light">
                    Details
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((order) => {
                  const isOpen = expandedId === order._id;
                  const isUpdating = Boolean(updatingIds[order._id]);
                  const count = countOrderItems(order.products);

                  return (
                    <React.Fragment key={order._id}>
                      <TableRow className="border-line-light hover:bg-cream-page/40">
                        <TableCell className="px-4 py-3.5 align-top">
                          <div className="flex items-center gap-1">
                            <span className="text-[13px] font-bold text-ink-dark">
                              #{shortOrderId(order.orderNumber)}
                            </span>
                            {order.orderNumber && (
                              <CopyOrderNumber value={order.orderNumber} />
                            )}
                          </div>
                          <p className="mt-0.5 whitespace-nowrap text-[11px] text-ink-light">
                            {formatOrderDate(order.OrderDate)}
                            {order.OrderDate &&
                              ` · ${formatOrderTime(order.OrderDate)}`}
                          </p>
                        </TableCell>

                        <TableCell className="max-w-[260px] px-4 py-3.5 align-top">
                          <p className="truncate text-[13px] font-semibold text-ink-dark">
                            {order.customerName?.trim() || "Unnamed customer"}
                          </p>
                          {order.email && (
                            <p className="truncate text-[12px] text-ink-light">
                              {order.email}
                            </p>
                          )}
                          {order.phone && (
                            <p className="text-[11px] text-ink-light">
                              {order.phone}
                            </p>
                          )}
                        </TableCell>

                        <TableCell className="px-4 py-3.5 align-top">
                          <DeliveryBadge method={order.deliveryMethod} />
                          <p className="mt-1 text-[12px] text-ink-light">
                            {count} {count === 1 ? "item" : "items"}
                          </p>
                        </TableCell>

                        <TableCell className="whitespace-nowrap px-4 py-3.5 align-top text-[13px] font-bold text-ink-dark">
                          {formatNaira(order.totalPrice)}
                        </TableCell>

                        <TableCell className="px-4 py-3.5 align-top">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusPill status={order.status} />
                            <StatusSelect
                              order={order}
                              updating={isUpdating}
                              onChange={handleStatusChange}
                            />
                          </div>
                        </TableCell>

                        <TableCell className="px-4 py-3.5 text-right align-top">
                          <button
                            type="button"
                            onClick={() => toggleExpand(order._id)}
                            aria-expanded={isOpen}
                            className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-line bg-white px-2.5 text-[12px] font-semibold text-ink-dark transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                          >
                            {isOpen ? "Hide" : "View"}
                            <ChevronDown
                              className={cn(
                                "h-3.5 w-3.5 transition-transform duration-200",
                                isOpen && "rotate-180",
                              )}
                              aria-hidden
                            />
                          </button>
                        </TableCell>
                      </TableRow>

                      {isOpen && (
                        <TableRow className="border-line-light bg-cream-page/60 hover:bg-cream-page/60">
                          <TableCell colSpan={6} className="p-4">
                            <AdminOrderDetailsPanel order={order} />
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <ShopPagination
            page={currentPage}
            totalPages={totalPages}
            onChange={changePage}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            itemLabel="orders"
          />
        </>
      }
    </div>
  );
}
