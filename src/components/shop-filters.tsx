"use client";

import React from "react";
import { ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { naira_sign } from "@/components/product-card";

/* ------------------------------------------------------------------ */
/* Collapsible sidebar section (Price, Availability, Category …)       */
/* ------------------------------------------------------------------ */

export const FilterSection = ({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) => {
  const [open, setOpen] = React.useState(defaultOpen);
  const contentId = React.useId();

  return (
    <section className="border-b border-line-light py-4 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={contentId}
        className="flex w-full items-center justify-between text-left text-[14px] font-semibold text-ink-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        {title}
        <ChevronUp
          aria-hidden
          className={cn(
            "h-4 w-4 text-ink-light transition-transform duration-200",
            !open && "rotate-180",
          )}
        />
      </button>
      <div id={contentId} hidden={!open} className="pt-3">
        {children}
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Square "checkbox" look, single choice (radio) semantics             */
/* ------------------------------------------------------------------ */

export const FilterOption = ({
  name,
  label,
  checked,
  onSelect,
  meta,
}: {
  name: string;
  label: string;
  checked: boolean;
  onSelect: () => void;
  meta?: number | string;
}) => (
  <label className="group flex cursor-pointer select-none items-center gap-2.5 py-1">
    <input
      type="radio"
      name={name}
      checked={checked}
      onChange={onSelect}
      className="peer sr-only"
    />
    <span
      aria-hidden
      className={cn(
        "flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-all",
        "peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40 peer-focus-visible:ring-offset-1",
        checked ?
          "border-brand bg-brand"
        : "border-line bg-white group-hover:border-brand/60",
      )}
    >
      {checked && (
        <svg viewBox="0 0 10 8" className="h-2 w-2.5" fill="none">
          <polyline
            points="1,4 4,7 9,1"
            stroke="white"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
    <span
      className={cn(
        "line-clamp-1 flex-1 text-[13px] leading-tight transition-colors",
        checked ?
          "font-semibold text-brand"
        : "text-ink group-hover:text-ink-dark",
      )}
    >
      {label}
    </span>
    {meta !== undefined && (
      <span className="text-[11px] text-ink-light">{meta}</span>
    )}
  </label>
);

/* ------------------------------------------------------------------ */
/* Dual-handle price range + min / max inputs                          */
/* ------------------------------------------------------------------ */

const thumb =
  "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-brand [&::-webkit-slider-thumb]:shadow-brand-sm " +
  "[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-brand";

export const formatNaira = (n: number) =>
  `${naira_sign}${n.toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;

const toNumber = (raw: string): number | null => {
  const digits = raw.replace(/[^\d]/g, "");
  return digits === "" ? null : Number(digits);
};

export const PriceRange = ({
  bounds,
  min,
  max,
  onChange,
}: {
  /** Cheapest and most expensive product price. */
  bounds: { min: number; max: number };
  /** Current selection; null = not set (falls back to the bound). */
  min: number | null;
  max: number | null;
  onChange: (next: { min: number | null; max: number | null }) => void;
}) => {
  const floor = bounds.min;
  const ceil = Math.max(bounds.max, floor + 1);
  const span = ceil - floor;
  const step =
    span > 100_000 ? 1000
    : span > 10_000 ? 500
    : 100;

  const low = Math.min(Math.max(min ?? floor, floor), ceil);
  const high = Math.max(Math.min(max ?? ceil, ceil), floor);
  const leftPct = ((Math.min(low, high) - floor) / span) * 100;
  const rightPct = ((Math.max(low, high) - floor) / span) * 100;

  // Values at the bounds mean "no limit", so we send null.
  const emit = (nextLow: number, nextHigh: number) =>
    onChange({
      min: nextLow <= floor ? null : nextLow,
      max: nextHigh >= ceil ? null : nextHigh,
    });

  return (
    <div>
      <div className="relative h-5">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-line" />
        <div
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-brand"
          style={{ left: `${leftPct}%`, right: `${100 - rightPct}%` }}
        />
        <input
          type="range"
          aria-label="Minimum price"
          min={floor}
          max={ceil}
          step={step}
          value={low}
          onChange={(e) => emit(Math.min(Number(e.target.value), high), high)}
          className={cn(
            "pointer-events-none absolute inset-0 h-5 w-full appearance-none bg-transparent",
            thumb,
          )}
        />
        <input
          type="range"
          aria-label="Maximum price"
          min={floor}
          max={ceil}
          step={step}
          value={high}
          onChange={(e) => emit(low, Math.max(Number(e.target.value), low))}
          className={cn(
            "pointer-events-none absolute inset-0 h-5 w-full appearance-none bg-transparent",
            thumb,
          )}
        />
      </div>

      <div className="mt-1 flex justify-between text-[11px] text-ink-light">
        <span>{formatNaira(floor)}</span>
        <span>{formatNaira(ceil)}</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <input
          type="text"
          inputMode="numeric"
          aria-label="Minimum price in naira"
          placeholder="Min"
          value={min ?? ""}
          onChange={(e) => onChange({ min: toNumber(e.target.value), max })}
          className="h-9 w-full rounded-[8px] border border-line bg-white px-3 text-[12px] text-ink-dark outline-none transition-colors placeholder:text-ink-light/70 focus:border-brand"
        />
        <input
          type="text"
          inputMode="numeric"
          aria-label="Maximum price in naira"
          placeholder="Max"
          value={max ?? ""}
          onChange={(e) => onChange({ min, max: toNumber(e.target.value) })}
          className="h-9 w-full rounded-[8px] border border-line bg-white px-3 text-[12px] text-ink-dark outline-none transition-colors placeholder:text-ink-light/70 focus:border-brand"
        />
      </div>
    </div>
  );
};
