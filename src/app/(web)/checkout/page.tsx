"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Copy,
  Landmark,
  MessageCircle,
  Store,
  Truck,
} from "lucide-react";
import toast from "react-hot-toast";
import useSWR from "swr";
import {
  ClerkLoaded,
  ClerkLoading,
  SignInButton,
  useUser,
} from "@clerk/nextjs";
import Loader from "@/components/loader";
import { naira_sign } from "@/components/product-card";
import { containerClass } from "@/components/section-header";
import { Spinner } from "@/components/ui/spinner";
import { getBankAccounts, getDeliveryFee } from "@/lib/api";
import {
  DELIVERY_OPTIONS,
  deliveryFeeFor,
  doorstepWindow,
  type DeliveryMethod,
} from "@/lib/delivery";
import { imageUrl } from "@/lib/image-url";
import { NIGERIA_STATES } from "@/lib/nigeria-states";
import { STORE } from "@/lib/store-info";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";
import { currencyFormatter } from "@/utilis/formatter";
import { getEffectivePrice } from "@/lib/product-pricing";
import useBasketStore, { BasketItem } from "@/store/store";

type Details = {
  method: DeliveryMethod;
  phone: string;
  address: string;
  state: string;
  city: string;
  landmark: string;
  note: string;
};

const EMPTY: Details = {
  method: "doorstep",
  phone: "",
  address: "",
  state: "Anambra",
  city: "",
  landmark: "",
  note: "",
};
const STORAGE_KEY = "checkout-details";

const money = (n: number) => `${naira_sign}${currencyFormatter(n)}`;

// Accepts 0806 066 5069, 806 066 5069 or +234 806 066 5069.
const normalizePhone = (raw: string) => {
  const digits = raw.replace(/\D/g, "").replace(/^234/, "");
  const local = digits.replace(/^0/, "");
  return /^\d{10}$/.test(local) ? `+234 ${local}` : null;
};

const composeAddress = (d: Details) =>
  d.method === "pickup" ?
    `Self pickup at ${STORE.addressFull}`
  : [
      `${d.address.trim()}, ${d.city.trim()}, ${d.state} State`,
      d.landmark.trim() && `Landmark: ${d.landmark.trim()}`,
      d.note.trim() && `Note: ${d.note.trim()}`,
    ]
      .filter(Boolean)
      .join(" — ")
      .slice(0, 500);

const validate = (d: Details) => {
  const errors: Partial<Record<keyof Details, string>> = {};
  if (!normalizePhone(d.phone)) errors.phone = "Enter a valid Nigerian number";
  if (d.method === "pickup") return errors;
  if (d.address.trim().length < 5) errors.address = "Enter your street address";
  if (!d.state) errors.state = "Select a state";
  if (d.city.trim().length < 2) errors.city = "Enter your city or town";
  return errors;
};

const inputCls = (error?: string) =>
  cn(
    "h-10 w-full rounded-[10px] border bg-white px-3 text-[13px] text-ink-dark outline-none transition-colors placeholder:text-ink-light/60 focus:border-brand focus:ring-1 focus:ring-brand/20",
    error ? "border-red-400" : "border-line",
  );

const Field = ({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1">
    <label
      htmlFor={htmlFor}
      className="text-[12px] font-semibold text-ink-dark"
    >
      {label}
    </label>
    {children}
    {error && (
      <p id={`${htmlFor}-error`} className="text-[11px] text-red-500">
        {error}
      </p>
    )}
  </div>
);

const Card = ({
  title,
  children,
  action,
}: {
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) => (
  <div className="rounded-[12px] border border-line bg-white p-4 md:p-5">
    {title && (
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-bold tracking-[-0.3px] text-ink-dark">
          {title}
        </h2>
        {action}
      </div>
    )}
    {children}
  </div>
);

const Steps = ({ step }: { step: 1 | 2 }) => (
  <ol className="mb-5 flex items-center gap-2 text-[12px] font-semibold">
    {[
      { n: 1, label: "Details" },
      { n: 2, label: "Payment" },
    ].map(({ n, label }, i) => (
      <li key={n} className="flex items-center gap-2">
        {i > 0 && <span className="h-px w-8 bg-line" aria-hidden />}
        <span
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-full text-[11px]",
            step > n ? "bg-brand text-white"
            : step === n ? "bg-brand text-white"
            : "bg-cream-card text-ink-light",
          )}
        >
          {step > n ?
            <Check className="h-3.5 w-3.5" aria-hidden />
          : n}
        </span>
        <span
          className={step >= n ? "text-ink-dark" : "text-ink-light"}
          aria-current={step === n ? "step" : undefined}
        >
          {label}
        </span>
      </li>
    ))}
  </ol>
);

const OrderSummary = ({
  items,
  method,
  doorstepFee,
}: {
  items: BasketItem[];
  method: DeliveryMethod;
  doorstepFee: number | null;
}) => {
  const units = items.reduce((n, i) => n + i.quantity, 0);
  const subtotal = items.reduce(
    (s, i) => s + getEffectivePrice(i.product) * i.quantity,
    0,
  );
  return (
    <div className="space-y-4 lg:sticky lg:top-40">
      <div className="overflow-hidden rounded-[16px] border border-line bg-white">
        <div className="flex items-start justify-between px-5 pb-4 pt-5">
          <div>
            <h3 className="text-base font-bold tracking-[-0.3px] text-ink-dark">
              Order Summary
            </h3>
            <p className="mt-0.5 text-[12px] text-ink-light">
              {items.length} {items.length === 1 ? "product" : "products"} •{" "}
              {units} {units === 1 ? "item" : "items"}
            </p>
          </div>
          <Link
            href="/cart-page"
            className="mt-0.5 shrink-0 text-[13px] font-bold text-brand underline underline-offset-2"
          >
            Edit Cart
          </Link>
        </div>
        <ul className="max-h-[320px] space-y-3 overflow-y-auto px-5">
          {items.map(({ product, quantity }) => (
            <li key={product._id} className="flex items-start gap-3">
              <div className="flex h-[64px] w-[56px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-line bg-cream-card">
                {product.image && (
                  <Image
                    src={imageUrl(product.image).url()}
                    alt=""
                    width={56}
                    height={64}
                    className="h-full w-full object-contain"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-[13px] font-semibold capitalize text-ink-dark">
                  {product.name}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-light">
                  Qty {quantity} × {money(getEffectivePrice(product))}
                </p>
              </div>
              <p className="shrink-0 text-[13px] font-bold text-ink-dark">
                {money(getEffectivePrice(product) * quantity)}
              </p>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-2.5 border-t border-line px-5 pb-5 pt-4">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-ink-light">Sub Total</span>
            <span className="font-bold text-ink-dark">{money(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-ink-light">
              Delivery{" "}
              <span className="text-[11px]">
                ({DELIVERY_OPTIONS[method].label})
              </span>
            </span>
            <span className="font-semibold text-ink-dark">
              {method === "pickup" ?
                "Free"
              : doorstepFee === null ?
                "…"
              : money(doorstepFee)}
            </span>
          </div>
          <div className="flex items-center justify-between text-[15px] font-bold tracking-[-0.2px]">
            <span className="text-ink-dark">Total</span>
            <span className="text-ink-dark">
              {money(subtotal + deliveryFeeFor(method, doorstepFee ?? 0))}
            </span>
          </div>
        </div>
      </div>
      <a
        href={STORE.whatsapp.href}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 rounded-[14px] border border-line bg-white p-4 transition-colors hover:border-brand"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand">
          <MessageCircle className="h-4 w-4" aria-hidden />
        </span>
        <span>
          <span className="block text-[12px] font-bold text-ink-dark">
            Need help?
          </span>
          <span className="block text-[12px] text-ink-light">
            Chat with us on WhatsApp: {STORE.whatsapp.label}
          </span>
        </span>
      </a>
    </div>
  );
};

// Plain number for pasting into banking apps: 22000 or 22000.50
const plainAmount = (n: number) =>
  Number.isInteger(n) ? String(n) : n.toFixed(2);

const CopyButton = ({
  label,
  copied,
  onCopy,
}: {
  label: string;
  copied: boolean;
  onCopy: () => void;
}) => (
  <button
    type="button"
    onClick={onCopy}
    aria-label={copied ? "Copied" : label}
    title={copied ? "Copied" : label}
    className={cn(
      "flex h-7 w-7 items-center justify-center rounded-md border transition-colors",
      copied ?
        "border-emerald-500 bg-emerald-50 text-emerald-600"
      : "border-brand/40 bg-white text-brand hover:bg-brand-subtle",
    )}
  >
    {copied ?
      <Check className="h-3.5 w-3.5" aria-hidden />
    : <Copy className="h-3.5 w-3.5" aria-hidden />}
    <span className="sr-only" aria-live="polite">
      {copied ? "Copied" : ""}
    </span>
  </button>
);

const CheckoutPage = () => {
  const hydrated = useHydrated();
  const router = useRouter();
  const { user } = useUser();
  const items = useBasketStore((s) => s.items);
  const clearBasket = useBasketStore((s) => s.clearBasket);

  const [step, setStep] = useState<1 | 2>(1);
  const [details, setDetails] = useState<Details>(() => {
    if (typeof window === "undefined") return EMPTY;
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      return saved ? { ...EMPTY, ...JSON.parse(saved) } : EMPTY;
    } catch {
      return EMPTY;
    }
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Details, string>>>(
    {},
  );
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { data: banks, isLoading: banksLoading } = useSWR(
    "get/bank-accounts",
    getBankAccounts,
  );

  const subtotal = items.reduce(
    (s, i) => s + getEffectivePrice(i.product) * i.quantity,
    0,
  );
  // Doorstep delivery fee from Sanity → Store settings (null while loading).
  const { data: doorstepFeeData } = useSWR("get/delivery-fee", getDeliveryFee);
  const doorstepFee = doorstepFeeData ?? null;
  const deliveryFee = deliveryFeeFor(details.method, doorstepFee ?? 0);
  const feeReady = details.method === "pickup" || doorstepFee !== null;
  const total = subtotal + deliveryFee;

  const update = <K extends keyof Details>(key: K, value: Details[K]) => {
    const next = { ...details, [key]: value };
    setDetails(next);
    if (errors[key]) setErrors({ ...errors, [key]: undefined });
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable: the form still works, it just won't survive a refresh */
    }
  };

  const goToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(details);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      document.getElementById(`checkout-${first}`)?.focus();
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const placeOrder = async () => {
    if (submitting) return;
    const phone = normalizePhone(details.phone);
    if (!phone) {
      setStep(1);
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/save-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          products: items.map((item) => ({
            productId: item.product._id,
            quantity: item.quantity,
          })),
          phone,
          address: composeAddress(details),
          deliveryMethod: details.method,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Failed to save order");

      // Snapshot what was bought for the success page (the order only stores references).
      sessionStorage.setItem(
        "order",
        JSON.stringify({
          ...data.order,
          deliveryMethod: details.method,
          items: items.map(({ product, quantity }) => ({
            _id: product._id,
            name: product.name,
            price: getEffectivePrice(product),
            image: product.image,
            quantity,
          })),
        }),
      );
      sessionStorage.removeItem(STORAGE_KEY);
      setPlaced(true);
      clearBasket();
      toast.success("Order placed");
      router.push("/success");
    } catch (error) {
      toast.error(
        `${error instanceof Error ? error.message : "Failed to save order"}. Please contact us if you have already paid.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(
        () => setCopiedKey((current) => (current === key ? null : current)),
        2000,
      );
    } catch {
      toast.error("Couldn't copy. Please copy it manually.");
    }
  };

  if (!hydrated || placed) return <Loader />;

  const breadcrumb = (
    <nav
      aria-label="Breadcrumb"
      className="mb-4 flex items-center gap-1.5 text-[12px]"
    >
      <Link href="/" className="text-ink-light hover:text-ink-dark">
        Home
      </Link>
      <ChevronRight className="h-3.5 w-3.5 text-ink-light" aria-hidden />
      <Link href="/cart-page" className="text-ink-light hover:text-ink-dark">
        Cart
      </Link>
      <ChevronRight className="h-3.5 w-3.5 text-ink-light" aria-hidden />
      <span className="font-medium text-brand" aria-current="page">
        Checkout
      </span>
    </nav>
  );

  if (items.length === 0) {
    return (
      <div className={`${containerClass} min-h-[60vh] py-8`}>
        {breadcrumb}
        <div className="flex flex-col items-center rounded-brand-lg border border-line bg-white px-6 py-12 text-center">
          <p className="text-[15px] font-semibold text-ink-dark">
            Your cart is empty
          </p>
          <p className="mt-1 text-[13px] text-ink-light">
            Add some products before checking out.
          </p>
          <Link
            href="/products"
            className="mt-5 rounded-brand-pill bg-brand px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-hover"
          >
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-cream-page pb-12">
      <div className={`${containerClass} py-5 md:py-8`}>
        {breadcrumb}

        <ClerkLoading>
          <Loader />
        </ClerkLoading>
        <ClerkLoaded>
          {!user ?
            <div className="mx-auto flex max-w-md flex-col items-center rounded-brand-lg border border-line bg-white px-6 py-10 text-center">
              <p className="text-[15px] font-semibold text-ink-dark">
                Sign in to check out
              </p>
              <p className="mt-1 text-[13px] text-ink-light">
                Your order is linked to your account so you can track it under
                “My orders”.
              </p>
              <SignInButton forceRedirectUrl="/checkout">
                <button
                  type="button"
                  className="mt-5 rounded-brand-pill bg-brand px-6 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-hover"
                >
                  Sign in
                </button>
              </SignInButton>
            </div>
          : <>
              <div className="mb-5">
                <h1 className="text-lg font-bold tracking-[-0.3px] text-ink-dark md:text-xl">
                  {step === 1 ? "Contact & delivery" : "Payment"}
                </h1>
                <p className="mt-1 text-[12px] font-medium text-ink">
                  {step === 1 ?
                    "Fill in your details to continue your order securely."
                  : "Pay by bank transfer, then confirm below."}
                </p>
              </div>
              <Steps step={step} />

              <div className="flex flex-col gap-6 lg:flex-row">
                <div className="min-w-0 flex-1 space-y-4">
                  {step === 1 ?
                    <form
                      noValidate
                      onSubmit={goToPayment}
                      className="space-y-4"
                    >
                      <Card title="Contact information">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <p className="text-[12px] font-semibold text-ink-dark">
                              Name
                            </p>
                            <p className="mt-1 truncate text-[13px] text-ink">
                              {user.fullName || user.firstName || "—"}
                            </p>
                          </div>
                          <div>
                            <p className="text-[12px] font-semibold text-ink-dark">
                              Email address
                            </p>
                            <p className="mt-1 truncate text-[13px] text-ink">
                              {user.primaryEmailAddress?.emailAddress ?? "—"}
                            </p>
                          </div>
                        </div>
                        <p className="mt-2 text-[11px] text-ink-light">
                          From your account. We send order updates to this
                          email.
                        </p>
                        <div className="mt-4">
                          <Field
                            label="Mobile number"
                            htmlFor="checkout-phone"
                            error={errors.phone}
                          >
                            <div className="flex gap-2">
                              <div className="flex h-10 w-[64px] shrink-0 items-center justify-center rounded-[10px] border border-line bg-cream-card text-[13px] text-ink-light">
                                +234
                              </div>
                              <input
                                id="checkout-phone"
                                type="tel"
                                inputMode="tel"
                                autoComplete="tel-national"
                                placeholder="0806 066 5069"
                                value={details.phone}
                                onChange={(e) =>
                                  update("phone", e.target.value)
                                }
                                aria-invalid={!!errors.phone}
                                aria-describedby={
                                  errors.phone ?
                                    "checkout-phone-error"
                                  : undefined
                                }
                                className={inputCls(errors.phone)}
                              />
                            </div>
                          </Field>
                        </div>
                      </Card>

                      <Card title="How do you want to get your order?">
                        <div
                          role="radiogroup"
                          aria-label="Delivery method"
                          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                        >
                          {(["doorstep", "pickup"] as const).map((m) => {
                            const selected = details.method === m;
                            const Icon = m === "doorstep" ? Truck : Store;
                            return (
                              <button
                                key={m}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                onClick={() => update("method", m)}
                                className={cn(
                                  "flex items-start gap-3 rounded-[12px] border-2 px-4 py-3 text-left transition-colors",
                                  selected ?
                                    "border-brand bg-brand-subtle/50"
                                  : "border-line hover:border-brand/40",
                                )}
                              >
                                <span
                                  className={cn(
                                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                                    selected ?
                                      "bg-brand text-white"
                                    : "bg-cream-card text-ink",
                                  )}
                                >
                                  <Icon className="h-4 w-4" aria-hidden />
                                </span>
                                <span className="min-w-0">
                                  <span className="flex items-center gap-2 text-[14px] font-bold text-ink-dark">
                                    {DELIVERY_OPTIONS[m].label}
                                    <span className="rounded-full bg-cream-card px-2 py-0.5 text-[10px] font-semibold text-ink">
                                      {m === "doorstep" ?
                                        doorstepFee === null ?
                                          "7–12 days"
                                        : `${money(doorstepFee)} · 7–12 days`
                                      : "Free"}
                                    </span>
                                  </span>
                                  <span className="mt-0.5 block text-[12px] text-ink-light">
                                    {DELIVERY_OPTIONS[m].description}
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {details.method === "doorstep" ?
                          <p className="mt-3 flex items-center gap-1.5 text-[12px] text-ink">
                            <CalendarDays
                              className="h-4 w-4 text-brand"
                              aria-hidden
                            />
                            Estimated delivery:{" "}
                            <span className="font-semibold text-ink-dark">
                              {doorstepWindow()}
                            </span>
                          </p>
                        : <p className="mt-3 text-[12px] text-ink">
                            Pick up from{" "}
                            <span className="font-semibold text-ink-dark">
                              {STORE.addressFull}
                            </span>{" "}
                            once your payment is confirmed.
                          </p>
                        }
                      </Card>

                      {details.method === "doorstep" && (
                        <Card title="Delivery address">
                          <div className="space-y-4">
                            <Field
                              label="Address"
                              htmlFor="checkout-address"
                              error={errors.address}
                            >
                              <input
                                id="checkout-address"
                                autoComplete="street-address"
                                placeholder="House number and street"
                                value={details.address}
                                onChange={(e) =>
                                  update("address", e.target.value)
                                }
                                aria-invalid={!!errors.address}
                                aria-describedby={
                                  errors.address ?
                                    "checkout-address-error"
                                  : undefined
                                }
                                className={inputCls(errors.address)}
                              />
                            </Field>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                              <Field
                                label="State"
                                htmlFor="checkout-state"
                                error={errors.state}
                              >
                                <select
                                  id="checkout-state"
                                  autoComplete="address-level1"
                                  value={details.state}
                                  onChange={(e) =>
                                    update("state", e.target.value)
                                  }
                                  className={cn(
                                    inputCls(errors.state),
                                    "cursor-pointer",
                                  )}
                                >
                                  <option value="">Select state</option>
                                  {NIGERIA_STATES.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                              </Field>
                              <Field
                                label="City / town"
                                htmlFor="checkout-city"
                                error={errors.city}
                              >
                                <input
                                  id="checkout-city"
                                  autoComplete="address-level2"
                                  placeholder="E.g. Onitsha"
                                  value={details.city}
                                  onChange={(e) =>
                                    update("city", e.target.value)
                                  }
                                  aria-invalid={!!errors.city}
                                  aria-describedby={
                                    errors.city ?
                                      "checkout-city-error"
                                    : undefined
                                  }
                                  className={inputCls(errors.city)}
                                />
                              </Field>
                              <Field
                                label="Landmark (optional)"
                                htmlFor="checkout-landmark"
                              >
                                <input
                                  id="checkout-landmark"
                                  placeholder="E.g. near the market"
                                  value={details.landmark}
                                  onChange={(e) =>
                                    update("landmark", e.target.value)
                                  }
                                  className={inputCls()}
                                />
                              </Field>
                            </div>
                            <Field
                              label="Delivery instruction (optional)"
                              htmlFor="checkout-note"
                            >
                              <textarea
                                id="checkout-note"
                                rows={3}
                                placeholder="E.g. call on arrival"
                                value={details.note}
                                onChange={(e) => update("note", e.target.value)}
                                className="w-full resize-none rounded-[10px] border border-line bg-white px-3 py-2.5 text-[13px] text-ink-dark outline-none transition-colors placeholder:text-ink-light/60 focus:border-brand focus:ring-1 focus:ring-brand/20"
                              />
                            </Field>
                          </div>
                        </Card>
                      )}

                      <div className="flex items-center justify-between gap-3 pt-1">
                        <Link
                          href="/cart-page"
                          className="flex items-center gap-2 rounded-brand-pill border border-line bg-white px-4 h-9 text-[13px] font-sembold text-ink-dark transition-colors hover:bg-cream-card"
                        >
                          <ArrowLeft className="h-4 w-4" aria-hidden />
                          Back to cart
                        </Link>
                        <button
                          type="submit"
                          className="flex items-center gap-2 rounded-brand-pill bg-brand px-5 h-9 text-[13px] font-semibold text-white shadow-brand-sm transition-colors hover:bg-brand-hover"
                        >
                          Continue to payment
                          <ArrowRight className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    </form>
                  : <>
                      <Card
                        title={
                          details.method === "pickup" ?
                            "Self pickup"
                          : "Delivering to"
                        }
                        action={
                          <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="text-[13px] font-bold text-brand underline underline-offset-2"
                          >
                            Edit
                          </button>
                        }
                      >
                        <p className="text-[13px] font-semibold text-ink-dark">
                          {user.fullName || user.firstName}
                          <span className="font-normal text-ink-light">
                            {" "}
                            · {normalizePhone(details.phone)}
                          </span>
                        </p>
                        <p className="mt-1 text-[13px] text-ink">
                          {composeAddress(details)}
                        </p>
                        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-light">
                          {details.method === "doorstep" ?
                            <>
                              <CalendarDays
                                className="h-3.5 w-3.5 text-brand"
                                aria-hidden
                              />
                              Estimated delivery: {doorstepWindow()} (7–12 days)
                            </>
                          : <>
                              <Store
                                className="h-3.5 w-3.5 text-brand"
                                aria-hidden
                              />
                              Ready to collect once your payment is confirmed
                            </>
                          }
                        </p>
                      </Card>

                      <Card title="Pay by bank transfer">
                        <div className="flex items-center justify-between gap-3 rounded-[12px] bg-brand-subtle/50 px-4 py-3">
                          <span className="text-[12px] font-semibold text-ink-dark">
                            Amount to pay
                          </span>
                          <span className="flex items-center gap-2">
                            <span className="text-[18px] font-bold text-brand">
                              {money(total)}
                            </span>
                            <CopyButton
                              label="Copy amount"
                              copied={copiedKey === "amount"}
                              onCopy={() => copy(plainAmount(total), "amount")}
                            />
                          </span>
                        </div>

                        <p className="mb-2 mt-4 text-[12px] font-semibold text-ink-dark">
                          {banks && banks.length > 1 ?
                            "Pay into any of these accounts"
                          : "Pay into this account"}
                        </p>
                        {banksLoading ?
                          <div className="h-[92px] animate-pulse rounded-[12px] bg-cream-card" />
                        : banks && banks.length > 0 ?
                          <ul className="space-y-3">
                            {banks.map((bank) => (
                              <li
                                key={bank._id}
                                className="rounded-[12px] border-[1.5px] border-brand/60 bg-white p-4"
                              >
                                <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-ink-dark">
                                  <Landmark
                                    className="h-4 w-4 text-brand"
                                    aria-hidden
                                  />
                                  {bank.accountName}
                                </div>
                                <dl className="grid gap-3 text-[13px] sm:grid-cols-2">
                                  <div>
                                    <dt className="text-[11px] text-ink-light">
                                      Bank
                                    </dt>
                                    <dd className="font-bold text-ink-dark">
                                      {bank.bankName}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-[11px] text-ink-light">
                                      Account number
                                    </dt>
                                    <dd className="flex items-center gap-2 font-bold tracking-wide text-ink-dark">
                                      {bank.accountNumber}
                                      <CopyButton
                                        label={`Copy ${bank.bankName ?? ""} account number`}
                                        copied={copiedKey === bank._id}
                                        onCopy={() =>
                                          copy(
                                            bank.accountNumber ?? "",
                                            bank._id,
                                          )
                                        }
                                      />
                                    </dd>
                                  </div>
                                </dl>
                              </li>
                            ))}
                          </ul>
                        : <div className="rounded-[12px] border border-line bg-cream-card p-4 text-[13px] text-ink">
                            Bank details aren&apos;t available right now. Please
                            message us on{" "}
                            <a
                              href={STORE.whatsapp.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-brand underline"
                            >
                              WhatsApp ({STORE.whatsapp.label})
                            </a>{" "}
                            to complete your order.
                          </div>
                        }
                        <p className="mt-4 text-[12px] leading-relaxed text-ink">
                          Transfer the exact amount, then tap{" "}
                          <span className="font-semibold">“I have paid”</span>.
                          We&apos;ll confirm your payment and email you, so you
                          don&apos;t need to send us a message. Orders are{" "}
                          <span className="font-semibold">cancelled</span> if
                          payment isn&apos;t received within 1 hour.
                        </p>
                      </Card>

                      <div className="flex items-center justify-between gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="flex items-center gap-2 rounded-[12px] border border-line bg-white px-4 py-2.5 text-[13px] font-bold text-ink-dark transition-colors hover:bg-cream-card"
                        >
                          <ArrowLeft className="h-4 w-4" aria-hidden />
                          Back
                        </button>
                        <button
                          type="button"
                          onClick={placeOrder}
                          disabled={
                            submitting ||
                            !feeReady ||
                            !banks ||
                            banks.length === 0
                          }
                          className="flex min-w-[150px] items-center justify-center gap-2 rounded-[12px] bg-brand px-5 py-2.5 text-[13px] font-bold text-white shadow-brand-sm transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          {submitting ?
                            <Spinner />
                          : "I have paid"}
                        </button>
                      </div>
                    </>
                  }
                </div>

                <aside className="w-full shrink-0 lg:w-[380px]">
                  <OrderSummary
                    items={items}
                    method={details.method}
                    doorstepFee={doorstepFee}
                  />
                </aside>
              </div>
            </>
          }
        </ClerkLoaded>
      </div>
    </div>
  );
};

export default CheckoutPage;
