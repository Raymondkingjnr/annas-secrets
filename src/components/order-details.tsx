"use client";

import React from "react";
import Link from "next/link";
import { ChevronDown, MapPin, Phone, Store, Truck } from "lucide-react";
import {
  countOrderItems,
  formatNaira,
  formatOrderDate,
  formatOrderTime,
  shortOrderId,
  statusKey,
} from "@/lib/order-format";
import { cn } from "@/lib/utils";
import ShopPagination from "@/components/shop-pagination";
import {
  CopyOrderNumber,
  ProductThumb,
  StatusPill,
} from "@/components/order-shared";
import ReviewButton from "./review-button";
import OrderEmptyState from "./order-empty-state";

const PAGE_SIZE = 5;

const OrderCard = ({
  order,
  defaultOpen = false,
}: {
  order: IOrderHistory;
  defaultOpen?: boolean;
}) => {
  const [open, setOpen] = React.useState(defaultOpen);
  const panelId = React.useId();

  const items = order.products ?? [];
  const count = countOrderItems(items);
  const deliveryFee = order.deliveryFee ?? 0;
  const subtotal = Math.max((order.totalPrice ?? 0) - deliveryFee, 0);
  const isPickup = order.deliveryMethod === "pickup";
  const canReview = statusKey(order.status) === "delivered";

  return (
    <article className="overflow-hidden rounded-brand-lg border border-line bg-white transition-shadow duration-300 ease-brand hover:shadow-brand-sm">
      {/* Summary row */}
      <div className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:gap-6 md:p-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className="flex items-center gap-1">
              <h3 className="text-[14px] font-bold tracking-wide text-ink-dark md:text-[15px]">
                #{shortOrderId(order.orderNumber)}
              </h3>
              {order.orderNumber && (
                <CopyOrderNumber value={order.orderNumber} />
              )}
            </div>
            <StatusPill status={order.status} />
          </div>
          <p className="mt-1 text-[12px] text-ink-light">
            {formatOrderDate(order.OrderDate)}
            {order.OrderDate && ` · ${formatOrderTime(order.OrderDate)}`} ·{" "}
            {count} {count === 1 ? "item" : "items"}
          </p>
        </div>

        {/* Thumbnails */}
        <div className="flex items-center -space-x-2">
          {items.slice(0, 4).map((item) => (
            <div key={item._key} className="rounded-brand-sm ring-2 ring-white">
              <ProductThumb item={item} />
            </div>
          ))}
          {items.length > 4 && (
            <span className="flex h-11 w-11 items-center justify-center rounded-brand-sm bg-cream-card text-[12px] font-semibold text-ink-dark ring-2 ring-white">
              +{items.length - 4}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-line-light pt-3 md:flex-col md:items-end md:border-0 md:pt-0">
          <div className="md:text-right">
            <p className="text-[11px] uppercase tracking-wide text-ink-light">
              Total
            </p>
            <p className="text-[16px] font-bold text-ink-dark">
              {formatNaira(order.totalPrice)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={panelId}
            className="flex h-9 items-center gap-1.5 rounded-[8px] border border-line bg-white px-3 text-[12px] font-semibold text-ink-dark transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            {open ? "Hide details" : "View details"}
            <ChevronDown
              aria-hidden
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                open && "rotate-180",
              )}
            />
          </button>
        </div>
      </div>

      {/* Details */}
      <div
        id={panelId}
        hidden={!open}
        className="border-t border-line-light bg-cream-page/50"
      >
        <div className="grid gap-5 p-4 md:grid-cols-[1fr_300px] md:p-5">
          {/* Items */}
          <div>
            <ul className="divide-y divide-line-light overflow-hidden rounded-brand-md border border-line bg-white">
              {items.length === 0 && (
                <li className="p-4 text-[13px] text-ink-light">
                  No items on this order.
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
                return (
                  <li
                    key={item._key}
                    className="flex items-center gap-3 p-3 md:gap-4"
                  >
                    <ProductThumb item={item} size="md" />

                    <div className="min-w-0 flex-1">
                      {slug ?
                        <Link
                          href={`/product/${slug}`}
                          className="line-clamp-2 text-[13px] font-semibold capitalize text-ink-dark hover:text-brand md:text-[14px]"
                        >
                          {name}
                        </Link>
                      : <p className="line-clamp-2 text-[13px] font-semibold text-ink-light">
                          {name}
                        </p>
                      }
                      <p className="mt-0.5 text-[12px] text-ink-light">
                        {item.quantity} × {formatNaira(price)}
                      </p>
                      {canReview && product?._id && (
                        <div className="mt-2 md:hidden">
                          <ReviewButton
                            productId={product._id}
                            productName={product.name ?? ""}
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <p className="text-[13px] font-bold text-ink-dark md:text-[14px]">
                        {formatNaira(price * (item.quantity ?? 0))}
                      </p>
                      {canReview && product?._id && (
                        <div className="hidden md:block">
                          <ReviewButton
                            productId={product._id}
                            productName={product.name ?? ""}
                          />
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Summary + delivery */}
          <aside className="space-y-4">
            <section className="rounded-brand-md border border-line bg-white p-4">
              <h4 className="text-[13px] font-bold text-ink-dark">
                Order summary
              </h4>
              <dl className="mt-3 space-y-2 text-[13px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-light">Subtotal</dt>
                  <dd className="text-ink-dark">{formatNaira(subtotal)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-light">Delivery</dt>
                  <dd className="text-ink-dark">
                    {deliveryFee > 0 ? formatNaira(deliveryFee) : "Free"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-line-light pt-2 text-[14px]">
                  <dt className="font-bold text-ink-dark">Total</dt>
                  <dd className="font-bold text-ink-dark">
                    {formatNaira(order.totalPrice)}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-brand-md border border-line bg-white p-4">
              <h4 className="flex items-center gap-2 text-[13px] font-bold text-ink-dark">
                {isPickup ?
                  <Store className="h-4 w-4 text-brand" aria-hidden />
                : <Truck className="h-4 w-4 text-brand" aria-hidden />}
                {isPickup ? "Self pickup" : "Doorstep delivery"}
              </h4>
              <div className="mt-3 space-y-2 text-[12px] text-ink">
                {order.customerName && (
                  <p className="font-semibold text-ink-dark">
                    {order.customerName}
                  </p>
                )}
                {order.address && !isPickup && (
                  <p className="flex gap-2">
                    <MapPin
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-light"
                      aria-hidden
                    />
                    <span className="break-words">{order.address}</span>
                  </p>
                )}
                {order.phone && (
                  <p className="flex items-center gap-2">
                    <Phone
                      className="h-3.5 w-3.5 shrink-0 text-ink-light"
                      aria-hidden
                    />
                    {order.phone}
                  </p>
                )}
                {!isPickup && (
                  <p className="text-ink-light">
                    Doorstep delivery takes 7–12 days.
                  </p>
                )}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </article>
  );
};

/* ------------------------------------------------------------------ */
/* List                                                                */
/* ------------------------------------------------------------------ */

export default function OrderHistory({ orders }: { orders: IOrderHistory[] }) {
  const [page, setPage] = React.useState(1);
  const topRef = React.useRef<HTMLDivElement>(null);

  const totalPages = Math.max(1, Math.ceil(orders.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = orders.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const changePage = (next: number) => {
    setPage(Math.min(Math.max(next, 1), totalPages));
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (!orders || orders.length === 0) return <OrderEmptyState />;

  return (
    <div ref={topRef} className="scroll-mt-40">
      <div className="space-y-4">
        {visible.map((order, i) => (
          <OrderCard
            key={order._id}
            order={order}
            defaultOpen={currentPage === 1 && i === 0}
          />
        ))}
      </div>

      <ShopPagination
        page={currentPage}
        totalPages={totalPages}
        onChange={changePage}
        totalItems={orders.length}
        pageSize={PAGE_SIZE}
        itemLabel="orders"
      />
    </div>
  );
}
