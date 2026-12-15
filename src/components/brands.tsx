"use client";

import useSWR from "swr";
import { getBrands } from "@/lib/api";
import CollectionCard, {
  CollectionCardSkeleton,
  type CardCategory,
} from "./collection-card";
import SectionHeader, { cardGridClass, containerClass } from "./section-header";

const BrandsCom = () => {
  const { data: brandsList, isLoading } = useSWR("get/brands", getBrands);

  return (
    <section className={`${containerClass} pt-9`}>
      <SectionHeader title="Brands" href="/brands" />

      {isLoading ?
        <div className={cardGridClass} aria-busy="true" aria-label="Loading">
          {Array.from({ length: 5 }).map((_, i) => (
            <CollectionCardSkeleton key={i} />
          ))}
        </div>
      : brandsList && brandsList.length > 0 ?
        <div className={cardGridClass}>
          {(brandsList as CardCategory[]).slice(0, 5).map((brand) => (
            <CollectionCard
              key={brand._id}
              item={brand}
              basePath="/brands"
              subtitle="Shop the brand"
            />
          ))}
        </div>
      : <p className="text-sm text-ink-light">No brands yet.</p>}
    </section>
  );
};

export default BrandsCom;
