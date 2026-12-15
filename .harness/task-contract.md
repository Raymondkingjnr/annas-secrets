# Task contract

```yaml
objective: Add optional discount pricing to products and use the effective price consistently across storefront, cart, checkout, and server-side order creation.
scope:
  - schemaTypes/product.ts
  - src/lib/sanityQueries.ts
  - src/lib/api.ts
  - src/lib/admin-types.ts
  - src/app/api/admin/products/route.ts
  - src/components/admin/admin-catalog.tsx
  - src/components/product-card.tsx
  - src/components/cart/cart-line.tsx
  - src/components/header.tsx
  - src/app/(web)/cart-page/page.tsx
  - src/app/(web)/checkout/page.tsx
  - src/app/(web)/product/[slug]/page.tsx
  - src/app/api/save-order/route.ts
  - src/store/store.ts
constraints:
  - Preserve existing products by treating missing discountPrice as no discount.
  - Discount price must be optional, non-negative, and lower than original price.
  - The server derives the effective price from Sanity; client prices are never trusted.
  - Never write product documents to the production dataset as part of this task.
acceptance:
  - Product admin can create/edit original price and optional discount price.
  - Product displays show discount and original prices when discounted.
  - Cart totals, checkout totals, and order records use discountPrice when present, otherwise price.
  - Query filtering and sorting use effective price.
  - Run typegen, format check, lint, typecheck, and build; record actual outcomes.
budget:
  max_attempts_per_failure: 3
  stop_and_report_when: same error twice with no new approach
```
