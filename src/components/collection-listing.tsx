"use client";

import React from "react";
import Link from "next/link";
import useSWR from "swr";
import { ChevronRight, Search, X } from "lucide-react";
import { PiEmptyThin } from "react-icons/pi";

import { getBrands, getCategory } from "@/lib/api";
import { cn } from "@/lib/utils";
import { containerClass } from "@/components/section-header";
import CollectionCard, {
  CollectionCardSkeleton,
  type CardCategory,
} from "@/components/collection-card";
import ShopPagination from "@/components/shop-pagination";
import BackToTopButton from "@/components/bact-to-top";

const PAGE_SIZE = 12;

const gridClass =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-4 xl:grid-cols-5";

// SWR keys match the home-page sections, so the data is shared from cache.
const SOURCES = {
  brands: { key: "get/brands", fetch: getBrands },
  categories: { key: "get/categories", fetch: getCategory },
} satisfies Record<
  string,
  { key: string; fetch: () => Promise<CardCategory[]> }
>;

type CollectionListingProps = {
  /** Which list to load. */
  source: keyof typeof SOURCES;
  /** Breadcrumb label and the toolbar heading ("All {label}"). */
  label: string;
  /** Singular / plural nouns for counts, e.g. "brand" / "brands". */
  singular: string;
  plural: string;
  eyebrow: string;
  title: string;
  description: string;
  /** Card link prefix: "/brands" or "/products". */
  basePath: string;
  cardSubtitle: string;
};

// Shared layout for /brands and /service (categories):
// breadcrumb, hero banner, search, card grid, pagination.
const CollectionListing = ({
  source,
  label,
  singular,
  plural,
  eyebrow,
  title,
  description,
  basePath,
  cardSubtitle,
}: CollectionListingProps) => {
  const [page, setPage] = React.useState(1);
  const [query, setQuery] = React.useState("");

  const { key, fetch } = SOURCES[source];
  const {
    data: items,
    error,
    isLoading,
    mutate,
  } = useSWR<CardCategory[]>(key, fetch);

  // A–Z, then filtered by the search box.
  const filtered = React.useMemo(() => {
    const term = query.trim().toLowerCase();
    return [...(items ?? [])]
      .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""))
      .filter((b) => !term || (b.name ?? "").toLowerCase().includes(term));
  }, [items, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const changePage = (next: number) => {
    setPage(Math.min(Math.max(next, 1), totalPages));
    document
      .getElementById("collection-grid")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const changeQuery = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-white pb-16">
      <BackToTopButton />

      <div className={cn(containerClass, "pt-5 md:pt-8")}>
        {/* Breadcrumb */}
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
            <li aria-current="page" className="font-medium text-brand">
              {label}
            </li>
          </ol>
        </nav>

        {/* Hero */}
        <section className="mt-5 overflow-hidden rounded-brand-lg border border-line bg-gradient-to-br from-cream-card/80 via-cream-page to-white px-6 py-8 md:px-8">
          <span className="inline-block rounded-brand-pill bg-brand-subtle px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-brand md:text-[11px]">
            {eyebrow}
          </span>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-ink-dark">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl font-semibold text-[13px] leading-relaxed text-ink md:text-[15px]">
            {description}
          </p>
        </section>

        {/* Toolbar */}
        <div
          id="collection-grid"
          className="mt-8 flex scroll-mt-40 flex-col gap-3 border-t border-line-light pt-6 sm:flex-row sm:items-center sm:justify-between md:mt-10"
        >
          <h2 className="text-[16px] font-bold text-ink-dark md:text-[18px]">
            All {label}{" "}
            <span className="text-[12px] font-normal text-ink-light md:text-[13px]">
              ({filtered.length} {filtered.length === 1 ? singular : plural})
            </span>
          </h2>

          <div className="relative w-full sm:w-[280px]">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-light"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => changeQuery(e.target.value)}
              placeholder={`Search ${plural}`}
              aria-label={`Search ${plural}`}
              className="h-10 w-full rounded-[8px] border border-line bg-white pl-9 pr-9 text-[13px] text-ink-dark outline-none transition-colors placeholder:text-ink-light/70 focus:border-brand [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => changeQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-ink-light transition-colors hover:bg-cream-page hover:text-ink-dark"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            )}
          </div>
        </div>

        <div className="mt-5">
          {/* Loading */}
          {isLoading && (
            <div className={gridClass} aria-busy="true" aria-label="Loading">
              {Array.from({ length: 10 }).map((_, i) => (
                <CollectionCardSkeleton key={i} />
              ))}
            </div>
          )}

          {/* Error */}
          {!isLoading && error && (
            <div className="flex flex-col items-center justify-center gap-3 rounded-brand-md border border-line bg-cream-page py-16 text-center">
              <p className="text-[15px] font-semibold text-ink-dark">
                We couldn&apos;t load {plural}.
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
          {!isLoading && !error && visible.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
              <PiEmptyThin size={40} className="text-ink-light" aria-hidden />
              <p className="text-[14px] text-ink">
                {query ?
                  <>
                    No {plural} match{" "}
                    <span className="font-semibold text-ink-dark">
                      &ldquo;{query}&rdquo;
                    </span>
                  </>
                : `No ${plural} yet.`}
              </p>
              {query && (
                <button
                  type="button"
                  onClick={() => changeQuery("")}
                  className="text-[12px] font-semibold text-brand hover:underline"
                >
                  Clear search
                </button>
              )}
            </div>
          )}

          {/* Grid + pagination */}
          {!isLoading && !error && visible.length > 0 && (
            <>
              <div className={gridClass}>
                {visible.map((item, i) => (
                  <CollectionCard
                    key={item._id}
                    item={item}
                    basePath={basePath}
                    subtitle={cardSubtitle}
                    priority={currentPage === 1 && i < 5}
                  />
                ))}
              </div>

              <ShopPagination
                page={currentPage}
                totalPages={totalPages}
                onChange={changePage}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                itemLabel={plural}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CollectionListing;
