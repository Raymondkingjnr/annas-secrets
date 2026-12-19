"use client";

import { useState } from "react";
import useSWR from "swr";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, MapPin, ShieldCheck, Trash2 } from "lucide-react";
import {
  ClerkLoaded,
  ClerkLoading,
  SignInButton,
  useUser,
} from "@clerk/nextjs";
import { emptyCartImg } from "@/asset";
import CartLine from "@/components/cart/cart-line";
import Loader from "@/components/loader";
import { naira_sign } from "@/components/product-card";
import { containerClass } from "@/components/section-header";
import { getDeliveryFee } from "@/lib/api";
import { STORE } from "@/lib/store-info";
import { useHydrated } from "@/lib/use-hydrated";
import { currencyFormatter } from "@/utilis/formatter";
import useBasketStore from "@/store/store";
import { getEffectivePrice } from "@/lib/product-pricing";
import { WhatsappIcon, WhatsappIconGreen } from "@/asset/icons/whatsapp";

const TRUST = [
  { icon: ShieldCheck, title: "Secure checkout", text: "Signed-in orders" },
  {
    icon: WhatsappIcon,
    title: "WhatsApp help",
    text: STORE.whatsapp.label,
  },
  { icon: MapPin, title: "Visit our store", text: "Onitsha" },
];

const checkoutBtn =
  "flex h-9 w-full items-center justify-center rounded-brand-pill bg-brand text-[13px] font-semibold text-white shadow-brand-sm transition-colors hover:bg-brand-hover";

const whatsappBtn =
  "flex h-9 w-full items-center justify-center gap-2 rounded-brand-pill bg-whatsapp text-[13px] font-semibold text-white transition-opacity hover:opacity-90";

// Signed in → /checkout. Signed out → sign in, then land on /checkout.
const CheckoutButton = ({
  className = checkoutBtn,
}: {
  className?: string;
}) => {
  const { user } = useUser();
  return (
    <>
      <ClerkLoading>
        <button type="button" disabled className={`${className} opacity-60`}>
          Proceed to Checkout
        </button>
      </ClerkLoading>
      <ClerkLoaded>
        {user ?
          <Link href="/checkout" className={`${className}`}>
            Proceed to Checkout
          </Link>
        : <SignInButton forceRedirectUrl="/checkout">
            <button type="button" className={`${className}`}>
              Sign in to checkout
            </button>
          </SignInButton>
        }
      </ClerkLoaded>
    </>
  );
};

const CartPage = () => {
  const hydrated = useHydrated();
  const items = useBasketStore((s) => s.items);
  const clearBasket = useBasketStore((s) => s.clearBasket);
  const [confirmClear, setConfirmClear] = useState(false);
  const { data: doorstepFee } = useSWR("get/delivery-fee", getDeliveryFee);
  const itemCount = items.reduce((n, item) => n + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + getEffectivePrice(item.product) * item.quantity,
    0,
  );
  const money = (n: number) => `${naira_sign}${currencyFormatter(n)}`;
  const whatsappMessage = [
    "Hello Annas Secrets, I would like to buy:",
    ...items.map(({ product, quantity }) => {
      const price = getEffectivePrice(product);
      return `• ${product.name ?? "Product"} — Qty ${quantity} × ${money(price)} = ${money(price * quantity)}`;
    }),
    `Subtotal: ${money(subtotal)}`,
    "Please help me place this order.",
  ].join("\n");
  const whatsappHref = `${STORE.whatsapp.href}?text=${encodeURIComponent(whatsappMessage)}`;

  if (!hydrated) return <Loader />;

  return (
    <div className="bg-cream-page pb-28 lg:pb-12">
      <div className={`${containerClass} py-5 md:py-8`}>
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex items-center gap-1.5 text-[12px]"
        >
          <Link href="/" className="text-ink-light hover:text-ink-dark">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-ink-light" aria-hidden />
          <span className="font-medium text-brand" aria-current="page">
            Your Cart
          </span>
        </nav>

        <div className="mb-4 flex items-baseline gap-2">
          <h1 className="text-lg font-semibold tracking-[-0.4px] text-ink-dark md:text-xl">
            Your Cart
          </h1>
          <span className="text-[12px] text-ink-light">
            ({itemCount} {itemCount === 1 ? "item" : "items"})
          </span>
        </div>

        {items.length === 0 ?
          <div className="flex flex-col items-center rounded-brand-lg border border-line bg-white px-6 py-12 text-center">
            <Image
              src={emptyCartImg}
              width={150}
              height={150}
              alt=""
              className="rounded-lg"
            />
            <p className="mt-4 text-[15px] font-semibold text-ink-dark">
              Your cart is empty
            </p>
            <p className="mt-1 text-[13px] text-ink-light">
              Browse our products and add something you love.
            </p>
            <Link
              href="/products"
              className="mt-5 rounded-brand-pill bg-brand px-5 h-9 text-[12px] font-semibold text-white transition-colors hover:bg-brand-hover"
            >
              Continue shopping
            </Link>
          </div>
        : <div className="flex flex-col items-start gap-6 lg:flex-row lg:gap-8">
            {/* Lines */}
            <div className="w-full min-w-0 flex-1">
              <div className="hidden items-center border-b border-line-light pb-3 text-[12px] font-semibold uppercase tracking-[0.5px] text-ink-light md:flex">
                <div className="min-w-0 flex-1">Item</div>
                <div className="flex shrink-0 items-center gap-8">
                  <div className="w-[100px]">Price</div>
                  <div className="w-[124px] text-center">Quantity</div>
                  <div className="w-[110px]">Total</div>
                </div>
                <div className="ml-6 w-[28px] shrink-0" />
              </div>
              <div className="flex flex-col gap-3 md:block">
                {items.map((item) => (
                  <CartLine key={item.product._id} item={item} />
                ))}
              </div>
              <div className="flex items-center justify-between gap-3 pt-5">
                <Link
                  href="/products"
                  className="inline-flex h-9 items-center rounded-brand-pill border border-brand px-5 text-[13px] font-semibold text-brand transition-colors hover:bg-brand-subtle"
                >
                  Continue Shopping
                </Link>
                {confirmClear ?
                  <div className="flex  items-center gap-3 text-[13px]">
                    {/* <span className="text-ink">Remove all items?</span> */}
                    <button
                      type="button"
                      onClick={() => {
                        clearBasket();
                        setConfirmClear(false);
                      }}
                      className="font-semibold text-red-500 hover:underline"
                    >
                      Yes, clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="font-semibold text-ink-dark hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                : <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-red-500 hover:underline"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                    Clear cart
                  </button>
                }
              </div>
            </div>

            {/* Summary */}
            <aside className="w-full shrink-0 lg:sticky lg:top-40 lg:w-[380px]">
              <div className="rounded-xl border border-line bg-white px-5 py-6 shadow-brand-sm">
                <h2 className="mb-3 text-base font-semibold text-ink-dark">
                  Order Summary
                </h2>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-ink-light">
                      Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"}
                      )
                    </span>
                    <span className="text-[14px] font-semibold text-ink-dark">
                      {money(subtotal)}
                    </span>
                  </div>
                  <p className="border-b border-line-light pb-3 text-[12px] text-ink-light">
                    Doorstep delivery{" "}
                    <span className="font-semibold text-ink-dark">
                      {doorstepFee === undefined ? "…" : money(doorstepFee)}
                    </span>{" "}
                    (7–12 days) or free self pickup — choose at checkout.
                  </p>
                  <div className="flex items-center justify-between pb-2">
                    <span className="text-[15px] font-semibold text-ink-dark">
                      Total
                    </span>
                    <span className="text-[18px] font-semibold text-ink-dark">
                      {money(subtotal)}
                    </span>
                  </div>
                  <CheckoutButton />
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={whatsappBtn}
                  >
                    <WhatsappIconGreen fill={"#22b71f"} aria-hidden />
                    Buy from WhatsApp
                  </a>
                  <div className="grid grid-cols-3 gap-2 border-t border-line-light pt-4">
                    {TRUST.map(({ icon: Icon, title, text }) => (
                      <div
                        key={title}
                        className="flex flex-col items-center gap-1 text-center"
                      >
                        <Icon className="h-4 w-4 text-brand" aria-hidden />
                        <p className="text-[11px] font-semibold leading-tight text-ink-dark">
                          {title}
                        </p>
                        <p className="text-[10px] text-ink-light">{text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        }
      </div>

      {/* Mobile sticky checkout bar */}
      {items.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 flex items-center gap-3 border-t border-line bg-white px-4 py-3 lg:hidden">
          <div className="shrink-0">
            <p className="text-[11px] text-ink-light">Total</p>
            <p className="text-[15px] font-bold text-ink-dark">
              {money(subtotal)}
            </p>
          </div>
          <div className="flex-1">
            <CheckoutButton />
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;
