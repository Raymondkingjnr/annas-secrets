import { Skeleton } from "@/components/ui/skeleton";
import { cardGridClass } from "./section-header";

// Matches the shape of ProductCard.
export const ProductCardSkeleton = () => {
  return (
    <div className="flex w-full flex-col overflow-hidden rounded-brand-md border border-line bg-white">
      <div className="flex h-[180px] items-center justify-center md:h-[200px]">
        <Skeleton className="h-[140px] w-[110px] rounded-brand-sm bg-cream-card" />
      </div>
      <div className="space-y-2 px-2.5 pb-2.5 pt-1">
        <Skeleton className="h-3.5 w-3/4 bg-cream-card" />
        <Skeleton className="h-3 w-1/3 bg-cream-card" />
        <div className="flex items-center justify-between pt-1">
          <Skeleton className="h-4 w-1/2 bg-cream-card" />
          <Skeleton className="h-[28px] w-[28px] rounded-[6px] bg-cream-card md:h-[32px] md:w-[32px]" />
        </div>
      </div>
    </div>
  );
};

// Legacy grid (used by pages that still use the `gridFit` layout).
export const ProductSkeletonGrid = ({ count = 4 }: { count?: number }) => {
  return (
    <div className=" gridFit gap-3 my-[4rem]">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
};

// Grid that matches the new home-page card grid.
export const CardGridSkeleton = ({ count = 5 }: { count?: number }) => {
  return (
    <div className={cardGridClass} aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
};
