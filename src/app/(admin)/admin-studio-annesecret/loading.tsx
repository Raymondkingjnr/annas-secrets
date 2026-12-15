import { Skeleton } from "@/components/ui/skeleton";

export default function AdminStudioLoading() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-6 md:px-6 md:py-8">
      <div className="mb-5 space-y-2">
        <Skeleton className="h-8 w-56 bg-cream-card" />
        <Skeleton className="h-4 w-80 max-w-full bg-cream-card" />
      </div>

      <div className="mb-6 flex gap-2 overflow-hidden border-b border-line pb-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-9 w-28 shrink-0 rounded-brand-pill bg-cream-card"
          />
        ))}
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-24 rounded-brand-md border border-line bg-white"
          />
        ))}
      </div>

      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-20 rounded-brand-md border border-line bg-white"
          />
        ))}
      </div>
    </div>
  );
}
