"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import ProductCard from "@/components/product-card";
import { cardGridClass, containerClass } from "@/components/section-header";
import { CardGridSkeleton } from "@/components/skeleton-comp";
import { useHydrated } from "@/lib/use-hydrated";
import useFavoritesStore from "@/store/favorites";

// Favourites are saved on this device (localStorage), so this page renders client-side.
export default function FavoritesPage() {
  const hydrated = useHydrated();
  const items = useFavoritesStore((s) => s.items);

  return (
    <section className={`${containerClass} min-h-[60vh] py-9`}>
      <h1 className="mb-5 text-xl font-bold text-ink-dark md:text-2xl">
        Your favourites
      </h1>

      {!hydrated ?
        <CardGridSkeleton count={5} />
      : items.length === 0 ?
        <div className="flex flex-col items-center gap-3 rounded-brand-lg border border-line bg-cream-card px-6 py-14 text-center">
          <Heart className="h-8 w-8 text-brand" aria-hidden />
          <p className="text-sm text-ink">
            Tap the heart on any product to save it here.
          </p>
          <Link
            href="/products"
            className="rounded-brand-pill bg-brand px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-hover"
          >
            Browse products
          </Link>
        </div>
      : <div className={cardGridClass}>
          {items.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      }
    </section>
  );
}
