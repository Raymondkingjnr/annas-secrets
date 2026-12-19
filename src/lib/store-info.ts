// Business details, set in .env (NEXT_PUBLIC_STORE_*). Used by the header,
// footer, cart, checkout, product and success pages.
// NEXT_PUBLIC_ values are baked in at build time: rebuild/redeploy after changing them.
// Each env var must be read literally (process.env.NEXT_PUBLIC_X) or Next won't inline it.
export const STORE = {
  name: process.env.NEXT_PUBLIC_STORE_NAME || "Annas Secrets",
  whatsapp: {
    label: process.env.NEXT_PUBLIC_STORE_WHATSAPP_LABEL || "0806 066 5069",
    href:
      process.env.NEXT_PUBLIC_STORE_WHATSAPP_URL ||
      "https://wa.me/2348060665069",
  },
  phone: {
    label: process.env.NEXT_PUBLIC_STORE_PHONE_LABEL || "0704 321 3295",
    href: process.env.NEXT_PUBLIC_STORE_PHONE_URL || "tel:+2347043213295",
  },
  address: process.env.NEXT_PUBLIC_STORE_ADDRESS || "52 Limca Road, Onitsha",
  addressFull:
    process.env.NEXT_PUBLIC_STORE_ADDRESS_FULL ||
    "No 52 Limca Road, beside Crunchies, Onitsha, Anambra State",
} as const;
