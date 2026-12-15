"use client";

import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Heart, PackageCheck, Trash2 } from "lucide-react";
import { imageUrl } from "@/lib/image-url";
import { STORE } from "@/lib/store-info";
import { cn } from "@/lib/utils";
import { currencyFormatter } from "@/utilis/formatter";
import useBasketStore, { BasketItem } from "@/store/store";
import useFavoritesStore from "@/store/favorites";
import { naira_sign, type CardProduct } from "@/components/product-card";
import QuantityStepper from "./quantity-stepper";
import { getEffectivePrice, hasValidDiscount } from "@/lib/product-pricing";

const money = (n: number) => `${naira_sign}${currencyFormatter(n)}`;

// One cart line: a table-like row on md+, a card on mobile.
const CartLine = ({ item }: { item: BasketItem }) => {
  const product = item.product as CardProduct;
  const name = product.name ?? "Product";
  const price = getEffectivePrice(product);
  const discounted = hasValidDiscount(product);
  const href = `/product/${product.slug?.current ?? ""}`;
  const stock = product.stock ?? item.quantity;
  const lineTotal = price * item.quantity;
  const src = product.image ? imageUrl(product.image).url() : null;

  const setQuantity = useBasketStore((s) => s.setQuantity);
  const removeLine = useBasketStore((s) => s.removeLine);
  const isFavorite = useFavoritesStore((s) =>
    s.items.some((p) => p._id === product._id),
  );
  const toggleFavorite = useFavoritesStore((s) => s.toggle);

  const lowStock = stock <= 5;

  const favoriteButton = (
    <button
      type="button"
      onClick={() => toggleFavorite(product)}
      aria-label={
        isFavorite ? `Remove ${name} from favourites` : `Save ${name}`
      }
      aria-pressed={isFavorite}
      className="text-ink transition-colors hover:text-brand"
    >
      <Heart
        className={cn("h-5 w-5", isFavorite && "fill-brand text-brand")}
        aria-hidden
      />
    </button>
  );

  const stepper = (
    <QuantityStepper
      quantity={item.quantity}
      max={stock}
      label={name}
      onChange={(q) => setQuantity(product._id, q)}
    />
  );

  const removeButton = (
    <button
      type="button"
      onClick={() => removeLine(product._id)}
      aria-label={`Remove ${name} from cart`}
      className="text-ink-light transition-colors hover:text-red-500"
    >
      <Trash2 className="h-[18px] w-[18px]" aria-hidden />
    </button>
  );

  const thumb = (className: string) => (
    <Link
      href={href}
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden bg-cream-card",
        className,
      )}
    >
      {src ?
        <Image
          src={src}
          alt={name}
          width={100}
          height={100}
          className="h-full w-full object-contain"
        />
      : null}
    </Link>
  );

  return (
    <>
      {/* Desktop row */}
      <div className="hidden items-start border-b border-b-line-light py-6 md:flex">
        <div className="flex min-w-0 flex-1 items-start">
          {thumb("h-[130px] w-[110px] rounded-brand-sm bg-white p-1")}
          <div className="min-w-0 flex-1 pl-5 pr-4">
            <Link
              href={href}
              className="line-clamp-2 font-semibold text-sm capitalize leading-snug text-ink-dark hover:text-brand"
            >
              {name}
            </Link>
            {product.brandName && (
              <p className="mt-1 capitalize font-semibold text-xs text-ink">
                {product.brandName}
              </p>
            )}
            {product.size && (
              <p className="mt-1 text-[12px] text-ink-light">{product.size}</p>
            )}
            <p className="mt-1.5 flex items-center gap-1 text-[12px] text-ink-light">
              Sold by :{" "}
              <span className="font-semibold text-ink-dark">{STORE.name}</span>
              <BadgeCheck
                className="h-3.5 w-3.5 text-emerald-500"
                aria-hidden
              />
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium",
                  lowStock ?
                    "bg-brand-subtle text-brand"
                  : "bg-emerald-50 text-emerald-600",
                )}
              >
                <PackageCheck className="h-3.5 w-3.5" aria-hidden />
                {lowStock ? `Only ${stock} left` : "In stock"}
              </span>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-start gap-8 pt-0.5">
          <div className="w-[100px] text-[13px] font-bold text-ink-dark">
            {money(price)}
            {discounted && (
              <p className="text-[11px] font-normal text-ink-light line-through">
                {money(product.price ?? 0)}
              </p>
            )}
          </div>
          <div className="flex w-[124px] justify-center">
            <QuantityStepper
              quantity={item.quantity}
              max={stock}
              label={name}
              size="lg"
              showMaxHint
              onChange={(q) => setQuantity(product._id, q)}
            />
          </div>
          <div className="w-[110px] text-[13px] font-bold text-ink-dark">
            {money(lineTotal)}
          </div>
        </div>
        <div className="ml-6 flex w-[28px] shrink-0 flex-col items-center gap-5 pt-0.5">
          {favoriteButton}
          {removeButton}
        </div>
      </div>

      {/* Mobile card */}
      <div className="overflow-hidden rounded-[14px] border border-line bg-white md:hidden">
        <div className="relative flex h-[104px]">
          {thumb("h-[104px] w-[84px] border-r border-line")}
          <div className="flex min-w-0 flex-1 flex-col gap-1 pl-3 pr-10 pt-4">
            <Link
              href={href}
              className="truncate text-[13px] font-semibold capitalize leading-tight text-ink-dark"
            >
              {name}
            </Link>
            {(product.brandName || product.size) && (
              <p className="text-[11px] text-ink-light">
                {[product.brandName, product.size].filter(Boolean).join(" · ")}
              </p>
            )}
            <p className="text-[12px] font-semibold text-ink">{money(price)}</p>
            {discounted && (
              <p className="text-[11px] text-ink-light line-through">
                {money(product.price ?? 0)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => toggleFavorite(product)}
            aria-label={
              isFavorite ? `Remove ${name} from favourites` : `Save ${name}`
            }
            aria-pressed={isFavorite}
            className="absolute right-[11px] top-[11px] text-brand"
          >
            <Heart
              className={cn("h-5 w-5", isFavorite && "fill-brand")}
              aria-hidden
            />
          </button>
        </div>
        <div className="flex h-[46px] items-center justify-between border-t border-line px-2">
          {stepper}
          <div className="flex items-center gap-3">
            <span className="text-[14px] font-semibold text-ink-dark">
              {money(lineTotal)}
            </span>
            {removeButton}
          </div>
        </div>
      </div>
    </>
  );
};

export default CartLine;
