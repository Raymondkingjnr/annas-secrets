# Progress

Durable state for agents and humans. Keep it short; newest first in each section.

## Facts

- Admin assistant (`src/lib/admin-agent.ts`) is update-only for products: instruction forbids creating them and `/api/admin/agent/publish` skips new product drafts (`isNew`). Server-side tools `get_sales_report` (units per product/category from non-cancelled orders, last N days; `buildSalesReport`) and `get_review_summary` return totals only, so orders stay out of the agent's read filter. Lint, tsc, scratch test of `buildSalesReport` pass; queries run read-only on `production` (0 orders, 0 reviews today). Not tried in a live chat. 2026-12-19
- Store contact details read from `NEXT_PUBLIC_STORE_*` env vars in `src/lib/store-info.ts`, falling back to the current values; changing them needs a rebuild. 2026-12-19

- Cart has a “Buy from WhatsApp” action using `STORE.whatsapp.href`; it opens a prefilled message with product names, quantities, effective prices, line totals, and subtotal. Typecheck passes; browser click-through not checked. 2026-12-16
- Admin Studio section tabs now render as a spaced left sidebar on desktop and a menu-triggered slide-in drawer on mobile. `pnpm lint` and `pnpm exec tsc --noEmit` pass under a clean environment; browser review remains. 2026-12-15
- Mobile admin sidebar toggle moved into the sticky navbar via `AdminShell`; workspace heading no longer contains the menu button. Clean-environment lint and typecheck pass. 2026-12-16
- Product pricing now keeps `price` as the original price and adds optional `discountPrice`; effective price is the discount only when it is non-negative and lower than `price`. Implementation is pending runtime verification and Sanity typegen because local Node exits with `SecItemCopyMatching failed -50`. 2026-12-15
- Product price typecheck fixes: `CardProduct` is now the narrow storefront/cart shape, cart store uses it directly, and product detail declares its selected discount field independently of stale generated types. `env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/Users/user pnpm exec tsc --noEmit` passes (0 errors); inherited env still causes Node's keychain error. 2026-12-15

- Package manager is pnpm 10 (`packageManager: pnpm@10.28.0`). `pnpm.onlyBuiltDependencies` allows install scripts for @clerk/shared, esbuild, sharp, unrs-resolver only.
- Typecheck baseline: 0 errors (2026-12-13). `ignoreBuildErrors` removed, so type errors now fail `pnpm build` and CI.
- Next 16 build prints "React 18 support is deprecated"; React 19 is required before Next 17.
- Hydration guards (`isClient` / sessionStorage reads in effects) in cart-page, success page and add-cart-button carry an `eslint-disable-next-line react-hooks/set-state-in-effect` with a reason. Keep them unless replacing the pattern.
- `next.config.ts` has `typescript.ignoreBuildErrors: true`, so `pnpm build` passes despite type errors.
- Env vars used: NEXT_PUBLIC_SANITY_PROJECT_ID, NEXT_PUBLIC_SANITY_PROJECT_DATASET, SANITY_STUDIO_TOKEN, NEXT_PUBLIC_PAYSTACK_PUBLIC_TOKEN, NEXT_PUBLIC_BASE_UR (sic), Clerk keys, VERCEL_URL.
- Sanity has a single `production` dataset (hard-coded in `sanity.config.ts`).
- `pnpm start` points at a non-existent `server.js`.
- `src/lib/backendClient.ts` is not imported anywhere.

## Decisions

- Home hero banners come from Sanity: new `banner` type (`schemaTypes/banner.ts`: image with hotspot + alt, title, description, "Show on home page" `isActive`, `sortOrder`). `getBanners()` (`src/lib/api.ts`, `getBannersQuery`) returns published, visible banners with an image, max 10, by `sortOrder`; the drafts filter is needed because the read client has a token. Home page (`src/app/(web)/page.tsx`) is now an async Server Component that passes banners to `Hero`; if there are none or Sanity fails, the hero shows the old default Picsum slides. Every hero CTA links to `/products` (label "Shop now" for Sanity banners). Hotspot is applied with `object-position`. Owner manages banners in Admin Studio → Banners (`admin-banners.tsx`, `/api/admin/banners` POST/PATCH multipart + DELETE JSON; delete also removes any Studio draft). Root `sanity.cli.ts` added and `pnpm typegen` now uses the installed Sanity v4 CLI instead of `sanity@latest`. 2026-12-15

- Delivery fee comes from Sanity: singleton `storeSettings` document (Studio → "Store settings", `doorstepDeliveryFee`, default 3500). Fetched by `getDeliveryFee()` (`src/lib/api.ts`) for the cart note and checkout; `/api/save-order` reads it server-side, adds it to `totalPrice` and saves `deliveryFee` on the order (client never sends the fee). Self pickup is free. If the settings doc is missing or invalid, `resolveDoorstepFee()` falls back to ₦3,500. 2026-12-14
- Delivery options: doorstep (7–12 days; `doorstepWindow()` in `src/lib/delivery.ts` shows the date range) or self pickup at the store. Checkout step 1 has a delivery-method card; pickup hides the address form and sends `address: "Self pickup at <store>"`. `/api/save-order` accepts `deliveryMethod` (zod enum, default "doorstep") and saves it; `order` schema has a `deliveryMethod` radio field. New success page: hero with order number + copy, 3-step progress (placed → payment confirmation → delivery/pickup), delivery and payment cards, purchased items (snapshot saved to sessionStorage by checkout), My orders / Continue shopping / WhatsApp (prefilled with order number); fallback when no recent order. 2026-12-14

- Bank accounts managed in Sanity: new `bankAccount` type (`schemaTypes/bankAccount.ts`: account name, bank, 10-digit account number, "Show at checkout", display order). Checkout payment step loads active accounts via `getBankAccounts()` (SWR key "get/bank-accounts"), shows each with a copy button, and has a copy button beside the amount (copies the plain number, e.g. 22000). With no active accounts it shows a WhatsApp message and disables "I have paid". Placeholder `STORE.bank` removed. Bank details are public (dataset is public), which is fine as they are shown to customers. 2026-12-14

- Cart + checkout in drinks.ng's layout. `/cart-page`: rows (md+) / cards (mobile) via `components/cart/cart-line.tsx` + `quantity-stepper.tsx`, sticky Order Summary, mobile sticky checkout bar; signed-out users get "Sign in to checkout" (redirects to /checkout). Checkout modal removed. New `/checkout` (client, 2 steps: contact & delivery → bank transfer) posts to `/api/save-order`; phone normalised to `+234 XXXXXXXXXX`, address composed from address/city/state/landmark/note (≤500 chars); form kept in sessionStorage (`checkout-details`), never in the URL. `/payment` now redirects to `/checkout`. Cart store gained `setQuantity` and `removeLine`. Bank details moved to `STORE.bank` in `src/lib/store-info.ts` (values unchanged; still look like placeholders). No pick-up option or delivery fee shown (no confirmed policy). `components/modal.tsx` is now unused. 2026-12-14

- Single-product page (`src/app/(web)/product/[slug]/page.tsx`) rebuilt in drinks.ng's layout: breadcrumb, gallery + info card (brand, title, rating, stock badge, size pill, price, store card, `PurchasePanel` with quantity + favourite + mobile sticky Add to Cart), About/Details/Reviews tabs, "You may also like", WhatsApp/call help banner, review summary with 5→1 bars + write-review CTA, FAQs. Only real info is shown (no fake "people viewed"/delivery claims); FAQs and value props come from the payment flow and `src/lib/store-info.ts`. One query `getProductDetailQuery`; fixes the old page crashing on unknown slugs and the always-false out-of-stock check. `product-reviews.tsx` is now unused. 2026-12-14

- Home page tidy-up: removed the "Brand Skin Care / Expore More" banner; bestsellers (`shop.tsx`, SWR key "get/top-sales") and brands now use `ProductCard` / `CategoryCard` (`basePath="/brands"`); every home section uses `SectionHeader`; `cardGridClass` is 2/3/4/5 columns (5 from `lg`). `bannerImg2` asset no longer used on the home page. 2026-12-13

- Storefront UI modelled on drinks.ng's layout (structure only; Annas Secrets colors, copy and data): sticky two-tier `header.tsx` (info strip with real contact details + main bar with Categories mega-menu, search, account, favourites, cart total, mobile drawer); `hero.tsx` fading carousel (autoplay 5s, pause on hover/focus, reduced-motion aware, swipe on mobile, Lorem Picsum placeholder photos via `unoptimized` next/image); shared `ProductCard` (size pill beside favourite heart, low-stock pill, rating, square add button → stepper); `CategoryCard` with the same shell; reviews section with real Sanity reviews. Header is now in-flow (`sticky`), so other pages' old 8–9rem top margins (for the old fixed header) leave extra space until reduced. 2026-12-13
- New optional `size` field on `product` (schemaTypes/product.ts). Card queries also project `brandName`, `rating` (math::avg of reviews), `reviewCount`; categories project `productCount`. `sanity.types.ts` NOT regenerated yet (schema extract needs network): run `pnpm typegen` locally. 2026-12-13
- Fixed SWR key collision: Featured Products and the bestsellers marquee both used "get/allPost"; Featured now uses "get/featured-products". 2026-12-13

- Brand theme from annasecret.com added as `--brand-*` RGB-channel variables in `:root` + Tailwind colors `brand`, `cream`, `ink`, `line`, `whatsapp`, plus `bg-brand-hero`/`bg-brand-banner`, `shadow-brand-*`, `rounded-brand-*`, `ease-brand`. Separate from shadcn tokens so other pages are unchanged. Applied to home-only sections (hero, collection, shop, brands, best-selling, new-arrivals, testimonials). Shared components (header, footer, product-card, add-cart-button, star-ratings, back-to-top) left on old colors for the owner to migrate. Fonts (site uses Playfair Display + Inter) not changed. 2026-12-13

- `/api/save-order` (direct bank transfer, no Paystack yet): requires Clerk sign-in; Zod-validated body of `{ products: [{ productId, quantity }], phone, address }`; prices, total, email, name, status (`pending`) all set server-side; stock decremented in one Sanity transaction guarded by `ifRevisionId` (409 if stock changed). Reason: the old route trusted every client field. 2026-12-13
- GROQ user input moved to `$params` (`getProductsQueries` returns `{ query, params }`; `searchProductByName` takes `$pattern`). GROQ forbids params in slices, so slice bounds stay interpolated but must be non-negative safe integers. 2026-12-13
- Tooling: Prettier 3 (`experimentalTernaries`, no Tailwind class sorting, to keep the reformat small), Husky + lint-staged pre-commit, GitHub Actions CI. One-time `prettier --write .` applied (mostly shadcn `ui/` files). 2026-12-13
- Removed `uuid` (no longer used); added `zod`, `server-only`, `prettier`, `husky`, `lint-staged`. 2026-12-13

- Upgraded Next.js 15.2.6 → 16.5.1 (latest). Minimal path: next-sanity 9 → 11.6, sanity + @sanity/vision 3.99 → 4.22, @clerk/nextjs → 6.39, eslint-config-next → 16.5.1; React stays 18.3. Reason: user request; next-sanity 9 does not support Next 16, and next-sanity 12+/Sanity 5+ require React 19. 2026-12-13
- Next 16 migration: `middleware.ts` → `proxy.ts`; `next lint` → `eslint .` (flat config imports eslint-config-next directly, `@eslint/eslintrc` removed); `[slug]` page `params` typed as Promise; `tsconfig.json` jsx → `react-jsx`; tailwind plugin imported instead of `require`. 2026-12-13
- Six duplicated inline `ProductSkeletonGrid` components replaced by one export in `src/components/skeleton-comp.tsx` (new react-hooks/static-components rule). 2026-12-13
- Switched npm → pnpm; lockfile created with `pnpm import` so resolved versions match the old `package-lock.json`. Reason: user request. 2026-12-13
- Declared `framer-motion@12.26.0`, `uuid@^11.1.0` and `@sanity/client@^7.14.0` explicitly: they were imported but only available through npm hoisting. Reason: pnpm's strict node_modules. 2026-12-13
- Added the repo harness (AGENTS.md, .harness/, .claude/skills/harness-*). 2026-12-13

## Progress

### Done

- Hero banners (schema, GROQ, `getBanners()`, hero wiring, Admin Studio Banners tab + `/api/admin/banners`): `pnpm typecheck` 0 errors, ESLint clean and Prettier clean on touched files, `next build --experimental-build-mode=compile` compiles (scratch copy, Google font mocked offline), GROQ queries run read-only against `production`. Not yet done: full `pnpm build` and a manual add/edit/hide/delete run in `pnpm dev` at 375px and 1280px. 2026-12-15
- Admin Studio write APIs integrated for `/admin-studio-annesecret`: `/api/admin/products` (`GET`/`POST`/`PATCH` with Sanity image upload, reference checks, slug uniqueness), `/api/admin/taxonomy` (`POST`/`PATCH` for categories & brands), and `/api/admin/store` (`PATCH` for `storeSettings.doorstepDeliveryFee` singleton and `bankAccount` create/edit/toggle). All admin UI forms wired with loading/error states and `UiFilterSelect` everywhere. Prettier (touched files), `pnpm lint`, `pnpm typecheck`, and `pnpm build` verified. 2026-12-14
- Admin Studio route `/admin-studio-annesecret` under separate `(admin)` layout (`src/app/(admin)/layout.tsx`): clean brand-themed header (Store + Sanity Studio links, Clerk `UserButton`), Clerk `auth()` gate, and 6-tab workspace (`src/components/admin/admin-workspace.tsx`) covering Orders (live via `/api/admin/orders`), Products, Categories, Brands (`admin-catalog.tsx`), Store Settings & Bank Accounts, and Reviews (`admin-store.tsx`), aligned with `schemaTypes/*`. Old `/admin` route removed. Prettier (touched files), `pnpm lint`, `pnpm typecheck`, and `pnpm build` verified. 2026-12-14
- Doorstep delivery fee from Sanity Store settings: cart note, checkout (method card, summary, amount to pay; pay button waits for the fee), success page subtotal/delivery/total, server-side total. 13 scratch Vitest cases pass; lint, typecheck, schema validation, scratch build and Playwright doorstep (₦20,500 = 17,000 + 3,500) / pickup (Free) flows pass. Next: publish Store settings in Studio, run `pnpm typegen`. 2026-12-14
- Security + tooling pass: save-order hardened (9 scratch Vitest cases pass), GROQ parameterized (verified with groq-js incl. injection attempts), type errors fixed and enforced, Prettier/Husky/CI added. Clean-checkout run of install → format:check → lint → typecheck → build passes.

- Next.js 16.5.1 upgrade: `pnpm lint` clean, `tsc` 1 error (baseline), `pnpm build` passes, built app serves /, /products, /brands, /cart-page, /search, /studio, /success (200) and /api/reviews returns 401 when signed out.
- npm → pnpm migration; `pnpm install --frozen-lockfile`, `pnpm lint` and `pnpm build` verified.

### In progress

-

### Blocked

-

### Next

- Restrict `/admin-studio-annesecret` and `/api/admin/*` to explicit admin accounts/roles before production, and verify `/admin-studio-annesecret` create/edit flows in `pnpm dev` at 375px and 1280px.

- Add the real bank account(s) in Studio → Bank accounts (checkout shows none until then).
- Run `pnpm typegen` (adds `BankAccount` and `Product.size` to `sanity.types.ts`).

- Run `pnpm typegen` so `Product.size` appears in `sanity.types.ts`; fill `size` on products in Studio.
- Add real hero banners in Admin Studio → Banners (Picsum defaults show until then).

- Top fixes in `.harness/CHECKLIST.md`.
- Upgrade React 18 → 19 (then next-sanity 13 / Sanity 7 and Clerk 7 become possible).

## Lessons

- GROQ does not allow `$params` inside slices (`[$start...$end]` fails with "slicing must use constant numbers"). Validate and interpolate integers instead.
- `tsc` on a fresh checkout needs `next typegen` first (creates `next-env.d.ts` for image imports and route types).

- pnpm does not hoist transitive deps: an import that "works" may be undeclared. Check `package.json` before importing.
