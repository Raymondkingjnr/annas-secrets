"use client";

import React from "react";
import Link from "next/link";
import useSWR from "swr";
import { ChevronRight, X } from "lucide-react";
import { PiEmptyThin } from "react-icons/pi";

import {
  getCategory,
  getPriceBounds,
  getProducts,
  getProductsCount,
} from "@/lib/api";
import type {
  ProductAvailability,
  ProductFilters,
  ProductSort,
} from "@/lib/sanityQueries";
import { cn } from "@/lib/utils";
import { Category } from "../../../../sanity.types";
import ProductCard from "@/components/product-card";
import { ProductCardSkeleton } from "@/components/skeleton-comp";
import BackToTopButton from "@/components/bact-to-top";
import ShopPagination from "@/components/shop-pagination";
import { containerClass } from "@/components/section-header";
import UiFilterSelect, {
  type UiFilterSelectOption,
} from "@/components/ui-filter-select";
import {
  FilterOption,
  FilterSection,
  PriceRange,
  formatNaira,
} from "@/components/shop-filters";

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

const PAGE_SIZE = 12;

const gridClass =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3 xl:grid-cols-4";

const SORT_OPTIONS: UiFilterSelectOption<ProductSort>[] = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "name-asc", label: "Name: A – Z" },
];

const AVAILABILITY_OPTIONS: UiFilterSelectOption<ProductAvailability>[] = [
  { value: "all", label: "All" },
  { value: "in", label: "In Stock" },
  { value: "out", label: "Out of Stock" },
];

// Mobile "Price" chip presets: value is "min-max" (empty side = no limit).
const PRICE_PRESETS: UiFilterSelectOption[] = [
  { value: "any", label: "Any price" },
  { value: "-10000", label: `Under ${formatNaira(10000)}` },
  {
    value: "10000-25000",
    label: `${formatNaira(10000)} – ${formatNaira(25000)}`,
  },
  {
    value: "25000-50000",
    label: `${formatNaira(25000)} – ${formatNaira(50000)}`,
  },
  { value: "50000-", label: `Over ${formatNaira(50000)}` },
];

type CategoryWithCount = Category & { productCount?: number };
type PriceSelection = { min: number | null; max: number | null };

const NO_PRICE: PriceSelection = { min: null, max: null };

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function useDebounce<T>(value: T, delay = 450) {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

// Height of the sticky site header, so our sticky bits sit right under it.
function useHeaderHeight(fallback = 120) {
  const [height, setHeight] = React.useState(fallback);
  React.useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const observer = new ResizeObserver(([entry]) =>
      setHeight(Math.round(entry.target.getBoundingClientRect().height)),
    );
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return height;
}

const presetToPrice = (value: string): PriceSelection => {
  if (value === "any") return NO_PRICE;
  const [lo, hi] = value.split("-");
  return { min: lo ? Number(lo) : null, max: hi ? Number(hi) : null };
};

const priceToPreset = ({ min, max }: PriceSelection) =>
  min === null && max === null ? "any" : `${min ?? ""}-${max ?? ""}`;

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const Products = () => {
  const headerHeight = useHeaderHeight();

  const [page, setPage] = React.useState(1);
  const [category, setCategory] = React.useState("");
  const [sort, setSort] = React.useState<ProductSort>("newest");
  const [availability, setAvailability] =
    React.useState<ProductAvailability>("all");
  const [price, setPrice] = React.useState<PriceSelection>(NO_PRICE);
  const debouncedPrice = useDebounce(price);

  const filters: ProductFilters = {
    sort,
    availability,
    minPrice: debouncedPrice.min ?? undefined,
    maxPrice: debouncedPrice.max ?? undefined,
  };

  /* ---- data ---- */
  const { data: categories = [] } = useSWR<CategoryWithCount[]>(
    "shop/categories",
    getCategory,
  );
  const { data: bounds } = useSWR("shop/price-bounds", getPriceBounds);

  const filterKey = [
    category,
    sort,
    availability,
    debouncedPrice.min,
    debouncedPrice.max,
  ] as const;

  const {
    data: products,
    error,
    isLoading,
    isValidating,
    mutate,
  } = useSWR(
    ["shop/products", page, ...filterKey],
    () => getProducts(page, PAGE_SIZE, category, "", undefined, filters),
    { keepPreviousData: true, revalidateOnFocus: false },
  );
  const { data: total = 0 } = useSWR(
    ["shop/count", ...filterKey],
    () => getProductsCount(category, "", filters),
    { keepPreviousData: true, revalidateOnFocus: false },
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeCategory = categories.find((c) => c.slug?.current === category);
  const hasFilters =
    category !== "" ||
    availability !== "all" ||
    price.min !== null ||
    price.max !== null;

  /* ---- handlers (every filter change goes back to page 1) ---- */
  const scrollToResults = () =>
    document
      .getElementById("shop-results")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });

  const changePage = (next: number) => {
    setPage(Math.min(Math.max(next, 1), totalPages));
    scrollToResults();
  };
  const changeCategory = (slug: string) => {
    setCategory(slug);
    setPage(1);
  };
  const changeSort = (value: ProductSort) => {
    setSort(value);
    setPage(1);
  };
  const changeAvailability = (value: ProductAvailability) => {
    setAvailability(value);
    setPage(1);
  };
  const changePrice = (value: PriceSelection) => {
    setPrice(value);
    setPage(1);
  };
  const clearFilters = () => {
    setCategory("");
    setAvailability("all");
    setPrice(NO_PRICE);
    setPage(1);
  };

  const categoryOptions: UiFilterSelectOption[] = [
    { value: "", label: "All Categories" },
    ...categories.map((c) => ({
      value: c.slug?.current ?? "",
      label: c.name ?? "Untitled",
      meta: c.productCount,
    })),
  ];

  const priceBounds =
    bounds && bounds.max != null ?
      { min: Math.floor(bounds.min ?? 0), max: Math.ceil(bounds.max) }
    : null;

  const title = activeCategory?.name ?? "All Products";
  const showSkeleton = isLoading && !products;
  const list = products ?? [];

  return (
    <div
      className="min-h-screen bg-white pb-16"
      style={{ "--shop-top": `${headerHeight}px` } as React.CSSProperties}
    >
      <BackToTopButton />

      {/* Breadcrumb + hero */}
      <div className={cn(containerClass, "pt-5 md:pt-8")}>
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1.5 text-[12px] text-ink-light">
            <li>
              <Link href="/" className="transition-colors hover:text-brand">
                Home
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight className="h-3 w-3" />
            </li>
            <li>
              {activeCategory ?
                <button
                  type="button"
                  onClick={() => changeCategory("")}
                  className="transition-colors hover:text-brand"
                >
                  Shop
                </button>
              : <span aria-current="page" className="font-medium text-brand">
                  Shop
                </span>
              }
            </li>
            {activeCategory && (
              <>
                <li aria-hidden>
                  <ChevronRight className="h-3 w-3" />
                </li>
                <li aria-current="page" className="font-medium text-brand">
                  {activeCategory.name}
                </li>
              </>
            )}
          </ol>
        </nav>

        <section className="mt-5 overflow-hidden rounded-brand-lg border border-line bg-gradient-to-br from-cream-card/80 via-cream-page to-white px-6 py-10">
          <span className="inline-block rounded-brand-pill bg-brand-subtle px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-brand md:text-[11px]">
            Skincare that works
          </span>
          <h1 className="mt-4 break-words text-xl font-bold tracking-tight text-ink-dark">
            {title}.
          </h1>
          <p className="mt-4 max-w-xl text-[13px] font-semibold leading-relaxed text-ink">
            Browse our full collection by category, then narrow it down with
            filters, availability and price controls.
          </p>
        </section>
      </div>

      {/* Mobile filter bar */}
      <div
        className="sticky z-30 mt-6 border-y border-line-light bg-white/95 backdrop-blur md:hidden"
        style={{ top: "var(--shop-top)" }}
      >
        <div className="flex gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <UiFilterSelect
            variant="chip"
            label="Sort"
            value={sort}
            onChange={changeSort}
            options={SORT_OPTIONS}
            active={sort !== "newest"}
          />
          <UiFilterSelect
            variant="chip"
            label="Price"
            placeholder="Price"
            value={priceToPreset(price)}
            onChange={(v) => changePrice(presetToPrice(v))}
            options={PRICE_PRESETS}
            active={price.min !== null || price.max !== null}
          />
          <UiFilterSelect
            variant="chip"
            label="Categories"
            placeholder="Categories"
            value={category}
            onChange={changeCategory}
            options={categoryOptions}
            active={category !== ""}
          />
          <UiFilterSelect
            variant="chip"
            label="Availability"
            value={availability}
            onChange={changeAvailability}
            options={AVAILABILITY_OPTIONS}
            active={availability !== "all"}
          />
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex h-8 shrink-0 items-center gap-1 rounded-[8px] px-2 text-[12px] font-semibold text-brand"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Sidebar + results */}
      <div
        className={cn(
          containerClass,
          "mt-4 flex gap-10 md:mt-10 md:border-t md:border-line-light md:pt-8",
        )}
      >
        <aside
          aria-label="Product filters"
          className="sticky hidden w-[230px] shrink-0 self-start md:block"
          style={{ top: "calc(var(--shop-top) + 16px)" }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-bold text-ink-dark">Filter</h2>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[12px] font-semibold text-brand hover:underline"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="mt-2 max-h-[calc(100vh-var(--shop-top)-80px)] overflow-y-auto pr-1">
            <FilterSection title="Price">
              {priceBounds ?
                <PriceRange
                  bounds={priceBounds}
                  min={price.min}
                  max={price.max}
                  onChange={changePrice}
                />
              : <div className="h-[86px] animate-pulse rounded-brand-sm bg-cream-page" />
              }
            </FilterSection>

            <FilterSection title="Availability">
              <div className="space-y-0.5">
                {AVAILABILITY_OPTIONS.map((o) => (
                  <FilterOption
                    key={o.value}
                    name="availability"
                    label={o.label}
                    checked={availability === o.value}
                    onSelect={() => changeAvailability(o.value)}
                  />
                ))}
              </div>
            </FilterSection>

            <FilterSection title="Category">
              <div className="space-y-0.5">
                {categoryOptions.map((o) => (
                  <FilterOption
                    key={o.value || "all"}
                    name="category"
                    label={o.label}
                    meta={o.meta}
                    checked={category === o.value}
                    onSelect={() => changeCategory(o.value)}
                  />
                ))}
              </div>
            </FilterSection>
          </div>
        </aside>

        <section
          id="shop-results"
          aria-labelledby="shop-results-title"
          className="min-w-0 flex-1 scroll-mt-[calc(var(--shop-top)+64px)] md:scroll-mt-[calc(var(--shop-top)+16px)]"
        >
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2
              id="shop-results-title"
              className="min-w-0 truncate text-[16px] font-bold text-ink-dark md:text-[18px]"
            >
              {title}{" "}
              <span className="text-[12px] font-normal text-ink-light md:text-[13px]">
                ({total} {total === 1 ? "product" : "products"})
              </span>
            </h2>

            <div className="hidden shrink-0 items-center gap-2 md:flex">
              <span className="text-[13px] text-ink">Sort by :</span>
              <UiFilterSelect
                label="Sort by"
                value={sort}
                onChange={changeSort}
                options={SORT_OPTIONS}
                align="end"
                className="w-[180px]"
              />
            </div>
          </div>

          {/* Loading (first load only) */}
          {showSkeleton && (
            <div className={gridClass} aria-busy="true" aria-label="Loading">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          )}

          {/* Error */}
          {error && !showSkeleton && (
            <div className="flex flex-col items-center justify-center gap-3 rounded-brand-md border border-line bg-cream-page py-16 text-center">
              <p className="text-[15px] font-semibold text-ink-dark">
                We couldn&apos;t load products.
              </p>
              <p className="text-[13px] text-ink-light">
                Check your connection and try again.
              </p>
              <button
                type="button"
                onClick={() => mutate()}
                className="mt-2 h-9 rounded-[8px] bg-brand px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover"
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty */}
          {!error && !showSkeleton && list.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
              <PiEmptyThin size={40} className="text-ink-light" aria-hidden />
              <p className="text-[14px] text-ink">No products found.</p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-[12px] font-semibold text-brand hover:underline"
                >
                  Clear all filters
                </button>
              )}
            </div>
          )}

          {/* Results */}
          {!error && list.length > 0 && (
            <>
              <div
                className={cn(
                  gridClass,
                  "transition-opacity duration-200",
                  isValidating && "opacity-60",
                )}
              >
                {list.map((item) => (
                  <ProductCard key={item._id} product={item} />
                ))}
              </div>

              <ShopPagination
                page={page}
                totalPages={totalPages}
                onChange={changePage}
                totalItems={total}
                pageSize={PAGE_SIZE}
                itemLabel="products"
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
};

export default Products;
