"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type ShopPaginationProps = {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  /** With these two, a "Showing 1–12 of 40 brands" line is shown. */
  totalItems?: number;
  pageSize?: number;
  /** Plural noun for the summary line, e.g. "products" or "brands". */
  itemLabel?: string;
  className?: string;
};

// 1 … 4 5 6 … 12  (at most 7 slots, so it fits a 375px screen)
export const getPageList = (
  current: number,
  total: number,
): (number | "gap-start" | "gap-end")[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  // Near the edges, show a run of 5 so the bar keeps the same width.
  let start = Math.max(2, current - 1);
  let end = Math.min(total - 1, current + 1);
  if (current <= 3) {
    start = 2;
    end = 5;
  } else if (current >= total - 2) {
    start = total - 4;
    end = total - 1;
  }

  const pages: (number | "gap-start" | "gap-end")[] = [1];
  if (start > 2) pages.push("gap-start");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("gap-end");
  pages.push(total);
  return pages;
};

const navButton =
  "flex h-9 items-center gap-1 rounded-[8px] border border-line bg-white px-2.5 text-[13px] font-medium text-ink-dark transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:pointer-events-none disabled:opacity-40 sm:px-3";

const ShopPagination = ({
  page,
  totalPages,
  onChange,
  totalItems,
  pageSize,
  itemLabel = "items",
  className,
}: ShopPaginationProps) => {
  if (totalPages <= 1) return null;

  const showSummary = totalItems !== undefined && pageSize !== undefined;
  const from = showSummary ? (page - 1) * pageSize + 1 : 0;
  const to = showSummary ? Math.min(page * pageSize, totalItems) : 0;

  return (
    <div
      className={cn(
        "mt-10 flex flex-col items-center gap-4 border-t border-line-light pt-6 md:flex-row md:justify-between",
        !showSummary && "md:justify-center",
        className,
      )}
    >
      {showSummary && (
        <p className="text-[13px] text-ink-light" aria-live="polite">
          Showing{" "}
          <span className="font-semibold text-ink-dark">
            {from}–{to}
          </span>{" "}
          of <span className="font-semibold text-ink-dark">{totalItems}</span>{" "}
          {itemLabel}
        </p>
      )}

      <nav aria-label="Pagination" className="flex items-center gap-1.5">
        <button
          type="button"
          className={navButton}
          onClick={() => onChange(page - 1)}
          disabled={page === 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">Previous</span>
        </button>

        {getPageList(page, totalPages).map((p) =>
          typeof p === "string" ?
            <span
              key={p}
              aria-hidden
              className="flex h-9 w-5 items-end justify-center pb-2 text-[13px] text-ink-light"
            >
              …
            </span>
          : <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              aria-current={p === page ? "page" : undefined}
              aria-label={`Page ${p}`}
              className={cn(
                "h-9 min-w-9 rounded-[8px] px-2 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                p === page ?
                  "bg-brand text-white shadow-brand-sm"
                : "border border-line bg-white text-ink-dark hover:border-brand hover:text-brand",
              )}
            >
              {p}
            </button>,
        )}

        <button
          type="button"
          className={navButton}
          onClick={() => onChange(page + 1)}
          disabled={page === totalPages}
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </nav>
    </div>
  );
};

export default ShopPagination;
