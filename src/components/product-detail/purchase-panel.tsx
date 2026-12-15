"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, Minus, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { useHydrated } from "@/lib/use-hydrated";
import useBasketStore from "@/store/store";
import useFavoritesStore from "@/store/favorites";
import type { CardProduct } from "@/components/product-card";

type PurchasePanelProps = {
  // Card-shaped product, so cart and favourites store the same data as ProductCard.
  product: CardProduct;
};

const PurchasePanel = ({ product }: PurchasePanelProps) => {
  const hydrated = useHydrated();
  const [quantity, setQuantity] = useState(1);
  const name = product.name ?? "this product";
  const stock = product.stock ?? 0;

  const inCartRaw = useBasketStore(
    (s) =>
      s.items.find((item) => item.product._id === product._id)?.quantity ?? 0,
  );
  const addItem = useBasketStore((s) => s.addItem);
  const isFavoriteRaw = useFavoritesStore((s) =>
    s.items.some((item) => item._id === product._id),
  );
  const toggleFavorite = useFavoritesStore((s) => s.toggle);

  const inCart = hydrated ? inCartRaw : 0;
  const isFavorite = hydrated && isFavoriteRaw;
  const available = Math.max(0, stock - inCart);
  const isOutOfStock = stock <= 0;
  const canAdd = available > 0;
  const qty = Math.min(quantity, Math.max(available, 1));

  const addToCart = () => {
    if (!canAdd) return;
    const count = Math.min(qty, available);
    for (let i = 0; i < count; i++) addItem(product);
    toast.success(`${count} × ${name} added to cart`);
    setQuantity(1);
  };

  const addLabel =
    isOutOfStock ? "Out of stock"
    : !canAdd ? "All available stock is in your cart"
    : "Add to Cart";

  const favoriteButton = (className: string) => (
    <button
      type="button"
      onClick={() => toggleFavorite(product)}
      aria-label={
        isFavorite ? `Remove ${name} from favourites` : `Save ${name}`
      }
      aria-pressed={isFavorite}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border border-line bg-white transition-colors hover:border-brand",
        className,
      )}
    >
      <Heart
        className={cn(
          "h-5 w-5",
          isFavorite ? "fill-brand text-brand" : "text-ink",
        )}
        aria-hidden
      />
    </button>
  );

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-[45px] items-center overflow-hidden rounded-full border border-line bg-white px-1">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={qty <= 1 || !canAdd}
              onClick={() => setQuantity(Math.max(1, qty - 1))}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-cream-card text-ink transition-colors hover:bg-cream-card-header disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-[18px] w-[18px]" aria-hidden />
            </button>
            <input
              inputMode="numeric"
              pattern="[0-9]*"
              aria-label="Quantity"
              value={canAdd ? qty : 0}
              disabled={!canAdd}
              onChange={(e) => {
                const n = Number(e.target.value.replace(/\D/g, ""));
                setQuantity(Number.isFinite(n) && n > 0 ? n : 1);
              }}
              className="w-14 bg-transparent text-center text-[16px] font-semibold text-ink-dark outline-none disabled:opacity-40"
            />
            <button
              type="button"
              aria-label="Increase quantity"
              disabled={qty >= available || !canAdd}
              onClick={() => setQuantity(qty + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-[18px] w-[18px]" aria-hidden />
            </button>
          </div>
          {/* On mobile the sticky bar has the heart. */}
          {favoriteButton("hidden h-[40px] w-[40px] md:flex")}
        </div>

        <button
          type="button"
          onClick={addToCart}
          disabled={!canAdd}
          className="hidden h-[40px] w-full rounded-xl bg-brand text-[15px] font-semibold text-white transition-all duration-200 hover:bg-brand-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-light md:block"
        >
          {addLabel}
        </button>

        {inCart > 0 && (
          <p className="text-[13px] text-ink">
            <span className="font-semibold text-ink-dark">{inCart}</span> in
            your cart ·{" "}
            <Link
              href="/cart-page"
              className="font-semibold text-brand hover:underline"
            >
              View cart
            </Link>
          </p>
        )}
      </div>

      {/* Mobile sticky bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 flex h-[80px] items-center gap-3 border-t border-line bg-white px-4 md:hidden">
        <button
          type="button"
          onClick={addToCart}
          disabled={!canAdd}
          className="h-[52px] flex-1 rounded-brand-pill bg-brand text-[16px] font-semibold text-white transition-all duration-200 hover:bg-brand-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-light"
        >
          {addLabel}
        </button>
        {favoriteButton("h-[52px] w-[52px]")}
      </div>
    </>
  );
};

export default PurchasePanel;
