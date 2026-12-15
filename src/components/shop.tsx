"use client";

import useSWR from "swr";
import { getTopSales } from "@/lib/api";
import ProductCard, { CardProduct } from "./product-card";
import SectionHeader, { cardGridClass, containerClass } from "./section-header";
import { CardGridSkeleton } from "./skeleton-comp";

// "Our Bestsellers": products marked `topSales` in Sanity.
const ShopGoal = () => {
  const { data: products, isLoading } = useSWR("get/top-sales", getTopSales);

  return (
    <section className={`${containerClass} pt-9`}>
      <SectionHeader title="Our Bestsellers" href="/products" />

      {isLoading ?
        <CardGridSkeleton count={5} />
      : products && products.length > 0 ?
        <div className={cardGridClass}>
          {(products as CardProduct[]).slice(0, 10).map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      : <p className="text-sm text-ink-light">No bestsellers yet.</p>}
    </section>
  );
};

export default ShopGoal;
