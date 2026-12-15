import { STORE } from "./store-info";

export type DeliveryMethod = "doorstep" | "pickup";

export const DELIVERY_OPTIONS: Record<
  DeliveryMethod,
  { label: string; short: string; description: string }
> = {
  doorstep: {
    label: "Doorstep delivery",
    short: "7–12 days",
    description: "We bring it to your address in 7–12 days",
  },
  pickup: {
    label: "Self pickup",
    short: "From our store",
    description: `Collect from our store at ${STORE.address}`,
  },
};

export const DOORSTEP_MIN_DAYS = 7;
export const DOORSTEP_MAX_DAYS = 12;

const addDays = (date: Date, days: number) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

const fmt = (d: Date) =>
  d.toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

// "Mon 21 Dec – Sat 26 Dec" for an order placed on `from`.
export function doorstepWindow(from: Date = new Date()) {
  return `${fmt(addDays(from, DOORSTEP_MIN_DAYS))} – ${fmt(addDays(from, DOORSTEP_MAX_DAYS))}`;
}

// Used only until Store settings is published in Sanity.
export const DEFAULT_DOORSTEP_FEE = 3500;

export const resolveDoorstepFee = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ?
    value
  : DEFAULT_DOORSTEP_FEE;

export const deliveryFeeFor = (method: DeliveryMethod, doorstepFee: number) =>
  method === "doorstep" ? doorstepFee : 0;
