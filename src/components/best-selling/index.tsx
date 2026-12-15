"use client";

import useSWR from "swr";
import { getFeaturedProduct } from "@/lib/api";
import ProductCard, { CardProduct } from "../product-card";
import SectionHeader, {
  cardGridClass,
  containerClass,
} from "../section-header";
import { CardGridSkeleton } from "../skeleton-comp";

const BestSelling = () => {
  const { data: featuredProducts, isLoading } = useSWR(
    "get/featured-products",
    getFeaturedProduct,
  );

  return (
    <section className={`${containerClass} pt-9`}>
      <SectionHeader title="Featured Products" href="/products" />

      {isLoading ?
        <CardGridSkeleton count={5} />
      : featuredProducts && featuredProducts.length > 0 ?
        <div className={cardGridClass}>
          {(featuredProducts as CardProduct[]).slice(0, 10).map((item) => (
            <ProductCard key={item._id} product={item} />
          ))}
        </div>
      : <p className="text-sm text-ink-light">No featured products yet.</p>}
    </section>
  );
};

export default BestSelling;
