"use client";

import useSWR from "swr";
import { getNewArrivalProduct } from "@/lib/api";
import ProductCard, { CardProduct } from "./product-card";
import SectionHeader, { cardGridClass, containerClass } from "./section-header";
import { CardGridSkeleton } from "./skeleton-comp";

const NewArrival = () => {
  const { data: newArrivals, isLoading } = useSWR(
    "get/new-arrivals",
    getNewArrivalProduct,
  );

  return (
    <section className={`${containerClass} pt-9`}>
      <SectionHeader title="Back In Stock" href="/products" />

      {isLoading ?
        <CardGridSkeleton count={5} />
      : newArrivals && newArrivals.length > 0 ?
        <div className={cardGridClass}>
          {(newArrivals as CardProduct[]).slice(0, 10).map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      : <p className="text-sm text-ink-light">No new arrivals yet.</p>}
    </section>
  );
};

export default NewArrival;
