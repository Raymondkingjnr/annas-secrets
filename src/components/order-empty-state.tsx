import Link from "next/link";
import { PackageSearch, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

type OrderEmptyStateProps = {
  /** "empty" = no orders yet; "error" = orders could not be loaded. */
  variant?: "empty" | "error";
  className?: string;
};

// Fills the space it is given and centres itself (parent should be flex-col).
const OrderEmptyState = ({
  variant = "empty",
  className,
}: OrderEmptyStateProps) => {
  const isError = variant === "error";

  return (
    <section
      className={cn(
        "flex flex-1 flex-col items-center justify-center px-4 py-16 text-center",
        className,
      )}
    >
      <div className="relative">
        <span
          aria-hidden
          className="absolute inset-0 -m-4 rounded-full bg-cream-card/70"
        />
        <span className="relative flex h-20 w-20 items-center justify-center rounded-full border border-line bg-white shadow-brand-sm">
          {isError ?
            <RotateCw className="h-8 w-8 text-brand" aria-hidden />
          : <PackageSearch className="h-8 w-8 text-brand" aria-hidden />}
        </span>
      </div>

      <h2 className="mt-8 text-base font-bold tracking-tight text-ink-dark">
        {isError ? "We couldn't load your orders" : "No orders yet"}
      </h2>
      <p className="mt-2 max-w-sm text-[12px] leading-relaxed text-ink-light">
        {isError ?
          "Something went wrong on our side. Refresh the page or try again in a moment."
        : "You haven't placed any orders. When you do, they'll show up here so you can follow them."
        }
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        {isError ?
          <Link
            href="/order"
            className="rounded-brand-pill bg-brand px-6 py-3 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            Try again
          </Link>
        : <>
            <Link
              href="/products"
              className="rounded-brand-pill bg-brand px-6 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover"
            >
              Start shopping
            </Link>
            <Link
              href="/service"
              className="rounded-brand-pill border border-line bg-white px-6 py-2 text-[13px] font-semibold text-ink-dark transition-colors hover:border-brand hover:text-brand"
            >
              Browse collections
            </Link>
          </>
        }
      </div>
    </section>
  );
};

export default OrderEmptyState;
