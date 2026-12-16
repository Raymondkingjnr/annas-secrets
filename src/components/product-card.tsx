"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, Minus, Plus, Star } from "lucide-react";
import type { Product } from "../../sanity.types";
import { imageUrl } from "@/lib/image-url";
import { currencyFormatter } from "@/utilis/formatter";
import { cn } from "@/lib/utils";
import { useHydrated } from "@/lib/use-hydrated";
import useBasketStore from "@/store/store";
import useFavoritesStore from "@/store/favorites";
import { getEffectivePrice, hasValidDiscount } from "@/lib/product-pricing";

export const naira_sign = "₦";

// Extra fields the card queries project (see sanityQueries.ts). All optional,
// so the card also works with plain Product documents.
export type CardProduct = Pick<
  Product,
  "_id" | "_type" | "name" | "slug" | "image" | "price" | "stock"
> & {
  discountPrice?: number | null;
  size?: string | null;
  brandName?: string | null;
  rating?: number | null;
  reviewCount?: number | null;
};

const LOW_STOCK = 5;

const ProductCard = ({ product }: { product: CardProduct }) => {
  const hydrated = useHydrated();
  const stock = product.stock ?? 0;
  const isOutOfStock = stock <= 0;
  const isLowStock = !isOutOfStock && stock <= LOW_STOCK;
  const href = `/product/${product.slug?.current ?? ""}`;
  const name = product.name ?? "";

  const cartCount = useBasketStore(
    (state) =>
      state.items.find((item) => item.product._id === product._id)?.quantity ??
      0,
  );
  const addItem = useBasketStore((state) => state.addItem);
  const removeItem = useBasketStore((state) => state.removeItem);

  const isFavorite = useFavoritesStore((state) =>
    state.items.some((item) => item._id === product._id),
  );
  const toggleFavorite = useFavoritesStore((state) => state.toggle);

  const inCart = hydrated ? cartCount : 0;
  const favorite = hydrated && isFavorite;
  const reviewCount = product.reviewCount ?? 0;
  const effectivePrice = getEffectivePrice(product);
  const discounted = hasValidDiscount(product);

  return (
    <article className="group flex h-full w-full flex-col overflow-hidden rounded-brand-md border border-line bg-white transition-shadow duration-300 ease-brand hover:shadow-brand-md">
      {/* Image area */}
      <div className="relative flex h-[180px] items-center justify-center bg-white md:h-[200px]">
        <Link
          href={href}
          className="absolute inset-0 z-[1]"
          aria-label={name}
        />

        {(isOutOfStock || isLowStock) && (
          <span className="absolute bottom-2 left-2 z-10 rounded-full bg-white/90 px-1.5 py-1 text-[9px] font-semibold uppercase leading-none text-brand shadow-brand-sm">
            {isOutOfStock ? "Sold out" : `Only ${stock} left`}
          </span>
        )}

        {/* Size + favourite */}
        <div className="absolute right-2 top-2 z-10 flex items-center gap-1.5">
          {product.size && (
            <span className="rounded-full bg-cream-card px-2 py-1 text-[10px] font-semibold leading-none text-ink-dark">
              {product.size}
            </span>
          )}
          <button
            type="button"
            onClick={() => toggleFavorite(product)}
            aria-label={
              favorite ? `Remove ${name} from favourites` : `Save ${name}`
            }
            aria-pressed={favorite}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-ink-light shadow-brand-sm transition-colors hover:text-brand"
          >
            <Heart
              className={cn("h-4 w-4", favorite && "fill-brand text-brand")}
              aria-hidden
            />
          </button>
        </div>

        {product.image && (
          <Image
            src={imageUrl(product.image).url()}
            alt={name || "Product image"}
            width={190}
            height={190}
            sizes="(max-width: 768px) 45vw, 200px"
            className={cn(
              "h-[160px] w-auto object-cover md:h-[185px] rounded",
              isOutOfStock && "opacity-50",
            )}
          />
        )}
      </div>

      {/* Details */}
      <div className="relative z-[2] flex flex-1 flex-col gap-1 px-2.5 pb-2.5 pt-1">
        <Link href={href} className="block" title={name}>
          <p className="line-clamp-1 text-[13px] font-semibold capitalize text-ink-dark">
            {name}
            {product.brandName && (
              <span className="ml-2 text-[11px] font-light normal-case text-ink-light">
                {product.brandName}
              </span>
            )}
          </p>
        </Link>

        <div className="flex items-center gap-0.5">
          <Star
            className={cn(
              "h-4 w-4",
              reviewCount > 0 ? "fill-amber-400 text-amber-400" : "text-line",
            )}
            aria-hidden
          />
          <span className="ml-0.5 text-[11px] text-ink">
            {reviewCount > 0 && product.rating != null ?
              `${product.rating.toFixed(1)} (${reviewCount})`
            : "0"}
          </span>
          <span className="sr-only">
            {reviewCount > 0 ? "average rating" : "no reviews yet"}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-0.5">
          <div className="min-w-0">
            <p className="text-[12px] font-bold text-ink-dark md:text-[14px]">
              {naira_sign}
              {currencyFormatter(effectivePrice)}
            </p>
            {discounted && (
              <p className="text-[10px] leading-tight text-ink-light line-through md:text-[11px]">
                {naira_sign}
                {currencyFormatter(product.price ?? 0)}
              </p>
            )}
            <p className="text-[9px] leading-tight text-ink-light md:text-[11px]">
              {isOutOfStock ? "Out of stock" : `${stock} in stock`}
            </p>
          </div>

          {inCart === 0 ?
            <button
              type="button"
              onClick={() => addItem(product)}
              disabled={isOutOfStock}
              aria-label={`Add ${name} to cart`}
              className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-[6px] bg-brand text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-line md:h-[32px] md:w-[32px]"
            >
              <Plus className="h-4 w-4" aria-hidden />
            </button>
          : <div className="flex shrink-0 items-center gap-1.5 rounded-[6px] border border-line p-0.5">
              <button
                type="button"
                onClick={() => removeItem(product._id)}
                aria-label={`Remove one ${name} from cart`}
                className="flex h-6 w-6 items-center justify-center rounded-[5px] text-ink-dark transition-colors hover:bg-brand-subtle"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden />
              </button>
              <span
                className="min-w-[1ch] text-center text-[12px] font-semibold text-ink-dark"
                aria-live="polite"
              >
                {inCart}
              </span>
              <button
                type="button"
                onClick={() => inCart < stock && addItem(product)}
                disabled={inCart >= stock}
                aria-label={`Add one more ${name} to cart`}
                className="flex h-6 w-6 items-center justify-center rounded-[5px] bg-brand text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-line"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          }
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
