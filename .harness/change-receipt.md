# Change receipt

```
OBJECTIVE:        Add a cart action that opens WhatsApp with the cart product names and prices.
CHANGED:
  - Added a “Buy from WhatsApp” link to the cart order summary.
  - Prefilled the WhatsApp message with each product name, quantity, effective unit price, line total, and cart subtotal using `STORE.whatsapp.href`.
VERIFIED:
  - Prettier on `src/app/(web)/cart-page/page.tsx` completed.
  - `env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/Users/user pnpm lint` -> exit 0 with two unused-import warnings (`src/app/(web)/page.tsx` and `src/components/admin/admin-shell.tsx`).
  - `env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/Users/user pnpm exec tsc --noEmit` -> exit 0 (0 errors).
  - `git diff --check` on the touched cart page -> exit 0.
NOT VERIFIED:
  - Browser click-through and WhatsApp message rendering.
DECISIONS:
  - Used the effective cart price, so discounted products send the sale amount. WhatsApp opens in a new tab.
RISKS:
  - None known beyond the missing browser check.
APPROVAL NEEDED: None.
HARNESS UPDATE:   None.
```
