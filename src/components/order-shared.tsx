"use client";

import React from "react";
import Image from "next/image";
import type { SanityImageSource } from "@sanity/image-url/lib/types/types";
import { Check, Copy, Package } from "lucide-react";
import { imageUrl } from "@/lib/image-url";
import { STATUS_STYLES, statusKey } from "@/lib/order-format";
import { cn } from "@/lib/utils";

/** Status badge pill used on customer and admin order views. */
export const StatusPill = ({ status }: { status?: string | null }) => {
  const key = statusKey(status);
  const s = key ? STATUS_STYLES[key] : null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-brand-pill px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
        s ? s.pill : "bg-cream-page text-ink ring-line",
      )}
    >
      <span
        aria-hidden
        className={cn("h-1.5 w-1.5 rounded-full", s ? s.dot : "bg-ink-light")}
      />
      {s?.label ?? status ?? "Unknown"}
    </span>
  );
};

/** Small clipboard copy button for an order reference or ID. */
export const CopyOrderNumber = ({
  value,
  label = "order number",
}: {
  value: string;
  label?: string;
}) => {
  const [copied, setCopied] = React.useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked (insecure context); nothing else to do.
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
      className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] text-ink-light transition-colors hover:bg-cream-page hover:text-brand"
    >
      {copied ?
        <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
      : <Copy className="h-3.5 w-3.5" aria-hidden />}
    </button>
  );
};

export type ThumbProduct = {
  product?: {
    name?: string | null;
    image?: SanityImageSource | null;
  } | null;
};

/** Square thumbnail for an order line item, with Package fallback. */
export const ProductThumb = ({
  item,
  size = "sm",
}: {
  item: ThumbProduct;
  size?: "sm" | "md";
}) => {
  const box = size === "sm" ? "h-11 w-11" : "h-16 w-16 md:h-[72px] md:w-[72px]";
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-brand-sm border border-line-light bg-cream-page",
        box,
      )}
    >
      {item.product?.image ?
        <Image
          src={imageUrl(item.product.image).url()}
          alt={item.product.name ?? "Product"}
          fill
          sizes={size === "sm" ? "44px" : "72px"}
          className="object-contain p-1"
        />
      : <div className="flex h-full w-full items-center justify-center text-ink-light">
          <Package className="h-4 w-4" aria-hidden />
        </div>
      }
    </div>
  );
};
