"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

type QuantityStepperProps = {
  quantity: number;
  max: number;
  onChange: (quantity: number) => void;
  label: string;
  /** "sm" for compact cards, "lg" for the desktop cart row. */
  size?: "sm" | "lg";
  /** Show "Max stock reached" under the control when quantity hits max. */
  showMaxHint?: boolean;
};

// − [n] + control. Typing a number is allowed; it is clamped to 1..max on blur.
const QuantityStepper = ({
  quantity,
  max,
  onChange,
  label,
  size = "sm",
  showMaxHint = false,
}: QuantityStepperProps) => {
  const [draft, setDraft] = useState<string | null>(null);
  const limit = Math.max(1, max);
  const atMax = quantity >= limit;
  const lg = size === "lg";

  const commit = (value: string) => {
    const n = Number(value);
    if (Number.isFinite(n) && n >= 1) onChange(Math.min(Math.floor(n), limit));
    setDraft(null);
  };

  const btn = cn(
    "flex shrink-0 items-center justify-center border border-brand/50 text-ink-dark transition-colors hover:bg-brand-subtle disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent",
    lg ? "h-7 w-7 rounded-2xl" : "h-6 w-6 rounded-[8px]",
  );
  const icon = lg ? "h-4 w-4" : "h-3 w-3";

  return (
    <div className="flex flex-col items-center">
      <div
        className={cn(
          "inline-flex items-center justify-between",
          lg ? "h-10 w-[124px] gap-1" : "h-8 w-[96px] px-[3px]",
        )}
      >
        <button
          type="button"
          className={btn}
          aria-label={`Decrease quantity of ${label}`}
          disabled={quantity <= 1}
          onClick={() => onChange(quantity - 1)}
        >
          <Minus className={icon} aria-hidden />
        </button>
        <input
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label={`Quantity of ${label}`}
          value={draft ?? String(quantity)}
          onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && commit(e.currentTarget.value)}
          className={cn(
            "w-full min-w-0 flex-1 rounded-[6px] bg-transparent text-center font-medium text-ink-dark outline-none focus:bg-brand-subtle",
            lg ? "text-[15px]" : "text-[13px]",
          )}
        />
        <button
          type="button"
          className={btn}
          aria-label={`Increase quantity of ${label}`}
          disabled={atMax}
          onClick={() => onChange(quantity + 1)}
        >
          <Plus className={icon} aria-hidden />
        </button>
      </div>
      {showMaxHint && atMax && (
        <p
          className="mt-1.5 text-[11px] font-medium text-red-500"
          role="status"
        >
          Max stock reached
        </p>
      )}
    </div>
  );
};

export default QuantityStepper;
