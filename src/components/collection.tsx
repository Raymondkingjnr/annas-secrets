"use client";

import useSWR from "swr";
import { getCategory } from "@/lib/api";
import CollectionCard, {
  CollectionCardSkeleton,
  type CardCategory,
} from "./collection-card";
import SectionHeader, { cardGridClass, containerClass } from "./section-header";

const Collection = () => {
  const { data: categories, isLoading } = useSWR("get/categories", getCategory);

  return (
    <section className={`${containerClass} pt-9`}>
      <SectionHeader title="Shop by Category" href="/service" />

      {isLoading ?
        <div className={cardGridClass} aria-busy="true" aria-label="Loading">
          {Array.from({ length: 5 }).map((_, i) => (
            <CollectionCardSkeleton key={i} />
          ))}
        </div>
      : categories && categories.length > 0 ?
        <div className={cardGridClass}>
          {(categories as CardCategory[]).map((category, i) => (
            <CollectionCard
              key={category._id}
              item={category}
              basePath="/products"
              subtitle="Shop the collection"
              priority={i < 5}
            />
          ))}
        </div>
      : <p className="text-sm text-ink-light">No categories yet.</p>}
    </section>
  );
};

export default Collection;
