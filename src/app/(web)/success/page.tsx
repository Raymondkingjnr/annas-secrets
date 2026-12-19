"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  CalendarDays,
  Check,
  Clock,
  Copy,
  Landmark,
  MapPin,
  PackageCheck,
  Phone,
  Store,
  Truck,
} from "lucide-react";
import Loader from "@/components/loader";
import { naira_sign } from "@/components/product-card";
import {
  DELIVERY_OPTIONS,
  doorstepWindow,
  type DeliveryMethod,
} from "@/lib/delivery";
import { imageUrl } from "@/lib/image-url";
import { STORE } from "@/lib/store-info";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";
import { currencyFormatter } from "@/utilis/formatter";
import type { Product } from "../../../../sanity.types";
import { WhatsappIconGreen } from "@/asset/icons/whatsapp";

// Saved to sessionStorage by the checkout page right after the order is created.
type SuccessOrder = {
  orderNumber?: string;
  customerName?: string;
  totalPrice?: number;
  OrderDate?: string;
  phone?: string;
  address?: string;
  deliveryMethod?: DeliveryMethod;
  deliveryFee?: number;
  items?: {
    _id: string;
    name?: string | null;
    price?: number | null;
    image?: Product["image"];
    quantity: number;
  }[];
};

const money = (n: number) => `${naira_sign}${currencyFormatter(n)}`;

const readOrder = (): SuccessOrder | null => {
  try {
    const raw = sessionStorage.getItem("order");
    return raw ? (JSON.parse(raw) as SuccessOrder) : null;
  } catch {
    return null;
  }
};

type StepState = "done" | "current" | "upcoming";

const ProgressStep = ({
  icon: Icon,
  title,
  text,
  state,
  last,
}: {
  icon: typeof Check;
  title: string;
  text: string;
  state: StepState;
  last?: boolean;
}) => (
  <li className="relative flex gap-3 pb-6 last:pb-0 md:flex-1 md:flex-col md:items-center md:pb-0 md:text-center">
    {!last && (
      <span
        className={cn(
          "absolute left-[17px] top-9 h-[calc(100%-36px)] w-0.5 md:left-[calc(50%+22px)] md:top-[17px] md:h-0.5 md:w-[calc(100%-44px)]",
          state === "done" ? "bg-brand" : "bg-line",
        )}
        aria-hidden
      />
    )}
    <span
      className={cn(
        "relative z-[1] flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
        state === "done" && "bg-brand text-white",
        state === "current" &&
          "bg-amber-100 text-amber-600 ring-4 ring-amber-50",
        state === "upcoming" && "bg-cream-card text-ink-light",
      )}
    >
      {state === "current" && (
        <span className="absolute inset-0 animate-ping rounded-full bg-amber-200 opacity-60 motion-reduce:hidden" />
      )}
      <Icon className="relative h-4 w-4" aria-hidden />
    </span>
    <div className="pt-1 md:max-w-[200px] md:pt-0">
      <p
        className={cn(
          "text-[13px] font-semibold",
          state === "upcoming" ? "text-ink-light" : "text-ink-dark",
        )}
      >
        {title}
      </p>
      <p className="mt-0.5 text-[12px] leading-snug text-ink-light">{text}</p>
    </div>
  </li>
);

const SuccessPage = () => {
  const hydrated = useHydrated();
  const order = useMemo(() => (hydrated ? readOrder() : null), [hydrated]);
  const [copied, setCopied] = useState(false);

  if (!hydrated) return <Loader />;

  if (!order?.orderNumber) {
    return (
      <div className="bg-cream-page px-4 py-16 h-screen grid place-items-center">
        <div className="mx-auto flex max-w-md flex-col items-center rounded-brand-lg border border-line bg-white px-6 py-12 text-center">
          <PackageCheck className="h-10 w-10 text-brand" aria-hidden />
          <h1 className="mt-4 text-lg font-bold text-ink-dark">
            No recent order here
          </h1>
          <p className="mt-1 text-[13px] text-ink-light">
            If you&apos;ve just placed an order, you can find it under My
            orders.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/order"
              className="rounded-brand-pill bg-brand px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-hover"
            >
              View my orders
            </Link>
            <Link
              href="/products"
              className="rounded-brand-pill border border-line bg-white px-5 py-2.5 text-[13px] font-semibold text-ink-dark hover:border-brand hover:text-brand"
            >
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const method: DeliveryMethod = order.deliveryMethod ?? "doorstep";
  const placedAt = order.OrderDate ? new Date(order.OrderDate) : new Date();
  const firstName = (order.customerName ?? "").split(" ")[0];
  const shortNumber = order.orderNumber.slice(0, 8).toUpperCase();
  const items = order.items ?? [];
  const itemsTotal = items.reduce((s, i) => s + (i.price ?? 0) * i.quantity, 0);
  const deliveryFee = order.deliveryFee ?? 0;
  // Total as calculated and saved by the server (items + delivery fee).
  const total = order.totalPrice ?? itemsTotal + deliveryFee;
  const deliveryWindow = doorstepWindow(placedAt);
  const whatsappHref = `${STORE.whatsapp.href}?text=${encodeURIComponent(
    `Hi, I just placed order #${shortNumber}.`,
  )}`;

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber ?? "");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard not available */
    }
  };

  return (
    <div className="bg-cream-page px-4 py-8 md:py-12">
      <div className="mx-auto max-w-[880px] space-y-5">
        {/* Hero */}
        <section className="overflow-hidden rounded-brand-lg border border-line bg-white">
          <div className="bg-brand-banner px-6 pb-8 pt-10 text-center">
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-brand-md"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-white">
                <Check className="h-7 w-7" strokeWidth={3} aria-hidden />
              </span>
            </motion.div>
            <h1 className="mt-5 text-xl font-bold tracking-[-0.3px] text-ink-dark md:text-2xl">
              Thank you{firstName ? `, ${firstName}` : ""}!
            </h1>
            <p className="mt-1 text-[14px] text-ink">
              Your order has been placed successfully.
            </p>

            <div className="mt-5 inline-flex items-center gap-2 rounded-brand-pill border border-line bg-white py-1.5 pl-4 pr-1.5 shadow-brand-sm">
              <span className="text-[12px] text-ink-light">Order</span>
              <span className="text-[14px] font-bold tracking-wide text-ink-dark">
                #{shortNumber}
              </span>
              <button
                type="button"
                onClick={copyNumber}
                aria-label={copied ? "Copied" : "Copy order number"}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full transition-colors",
                  copied ?
                    "bg-emerald-50 text-emerald-600"
                  : "bg-brand-subtle text-brand hover:bg-brand hover:text-white",
                )}
              >
                {copied ?
                  <Check className="h-3.5 w-3.5" aria-hidden />
                : <Copy className="h-3.5 w-3.5" aria-hidden />}
              </button>
            </div>
            <p className="mt-2 text-[11px] text-ink-light">
              Placed{" "}
              {placedAt.toLocaleString("en-NG", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          </div>

          {/* Progress */}
          <ol className="flex flex-col border-t border-line-light px-6 py-6 md:flex-row md:px-10">
            <ProgressStep
              icon={Check}
              title="Order placed"
              text="We've received your order"
              state="done"
            />
            <ProgressStep
              icon={Clock}
              title="Payment confirmation"
              text="We'll check your transfer and email you once it's confirmed"
              state="current"
            />
            <ProgressStep
              icon={method === "doorstep" ? Truck : Store}
              title={
                method === "doorstep" ? "Doorstep delivery" : "Ready for pickup"
              }
              text={
                method === "doorstep" ?
                  `Expected ${deliveryWindow}`
                : `Collect at ${STORE.address}`
              }
              state="upcoming"
              last
            />
          </ol>
        </section>

        {/* Details */}
        <div className="grid gap-5 md:grid-cols-2">
          <section className="rounded-brand-lg border border-line bg-white p-5">
            <h2 className="mb-4 flex items-center gap-2 text-[15px] font-bold text-ink-dark">
              {method === "doorstep" ?
                <Truck className="h-4 w-4 text-brand" aria-hidden />
              : <Store className="h-4 w-4 text-brand" aria-hidden />}
              {DELIVERY_OPTIONS[method].label}
            </h2>
            <dl className="space-y-3 text-[13px]">
              {method === "doorstep" && (
                <div className="flex gap-2.5">
                  <CalendarDays
                    className="mt-0.5 h-4 w-4 shrink-0 text-ink-light"
                    aria-hidden
                  />
                  <div>
                    <dt className="text-[11px] text-ink-light">
                      Estimated delivery (7–12 days)
                    </dt>
                    <dd className="font-semibold text-ink-dark">
                      {deliveryWindow}
                    </dd>
                  </div>
                </div>
              )}
              <div className="flex gap-2.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-ink-light"
                  aria-hidden
                />
                <div>
                  <dt className="text-[11px] text-ink-light">
                    {method === "doorstep" ?
                      "Delivery address"
                    : "Pickup location"}
                  </dt>
                  <dd className="text-ink-dark">
                    {method === "doorstep" ? order.address : STORE.addressFull}
                  </dd>
                </div>
              </div>
              {order.phone && (
                <div className="flex gap-2.5">
                  <Phone
                    className="mt-0.5 h-4 w-4 shrink-0 text-ink-light"
                    aria-hidden
                  />
                  <div>
                    <dt className="text-[11px] text-ink-light">Phone</dt>
                    <dd className="text-ink-dark">{order.phone}</dd>
                  </div>
                </div>
              )}
            </dl>
          </section>

          <section className="rounded-brand-lg border border-line bg-white p-5">
            <h2 className="mb-4 flex items-center gap-2 text-[15px] font-bold text-ink-dark">
              <Landmark className="h-4 w-4 text-brand" aria-hidden />
              Payment
            </h2>
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-ink-light">Bank transfer</span>
              <span className="text-[18px] font-bold text-ink-dark">
                {money(total)}
              </span>
            </div>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[12px] font-semibold text-amber-700">
              <Clock className="h-3.5 w-3.5" aria-hidden />
              Awaiting confirmation
            </span>
            <p className="mt-3 text-[12px] leading-relaxed text-ink">
              We&apos;ll email you as soon as your payment is confirmed, so you
              don&apos;t need to message us. Orders are cancelled if payment
              isn&apos;t received within 1 hour.
            </p>
          </section>
        </div>

        {/* Items */}
        {items.length > 0 && (
          <section className="rounded-brand-lg border border-line bg-white p-5">
            <h2 className="mb-4 text-[15px] font-bold text-ink-dark">
              Your items
            </h2>
            <ul className="divide-y divide-line-light">
              {items.map((item) => (
                <li key={item._id} className="flex items-center gap-3 py-3">
                  <div className="flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-line bg-cream-card">
                    {item.image && (
                      <Image
                        src={imageUrl(item.image).url()}
                        alt=""
                        width={48}
                        height={56}
                        className="h-full w-full object-contain"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold capitalize text-ink-dark">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-ink-light">
                      Qty {item.quantity} × {money(item.price ?? 0)}
                    </p>
                  </div>
                  <p className="text-[13px] font-bold text-ink-dark">
                    {money((item.price ?? 0) * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-2 border-t border-line pt-3 text-[13px]">
              <div className="flex items-center justify-between">
                <dt className="text-ink-light">Subtotal</dt>
                <dd className="font-semibold text-ink-dark">
                  {money(itemsTotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-light">
                  Delivery ({DELIVERY_OPTIONS[method].label})
                </dt>
                <dd className="font-semibold text-ink-dark">
                  {deliveryFee > 0 ? money(deliveryFee) : "Free"}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-line-light pt-2">
                <dt className="text-[14px] font-bold text-ink-dark">Total</dt>
                <dd className="text-[16px] font-bold text-ink-dark">
                  {money(total)}
                </dd>
              </div>
            </dl>
          </section>
        )}

        {/* Actions */}
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/order"
            className="w-full rounded-brand-pill bg-brand px-6 py-3 text-center text-[14px] font-semibold text-white shadow-brand-sm transition-colors hover:bg-brand-hover sm:w-auto"
          >
            View my orders
          </Link>
          <Link
            href="/products"
            className="w-full rounded-brand-pill border border-line bg-white px-6 py-3 text-center text-[14px] font-semibold text-ink-dark transition-colors hover:border-brand hover:text-brand sm:w-auto"
          >
            Continue shopping
          </Link>
        </div>
        <p className="text-center text-[12px] text-ink-light">
          Questions about your order?{" "}
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
          >
            <WhatsappIconGreen aria-hidden />
            WhatsApp us
          </a>
        </p>
      </div>
    </div>
  );
};

export default SuccessPage;
