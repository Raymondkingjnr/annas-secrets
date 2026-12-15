"use client";

import useSWR from "swr";
import { Star } from "lucide-react";
import { getReviewsWithProduct } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Review } from "../../sanity.types";
import SectionHeader, { containerClass } from "./section-header";

type ReviewWithProduct = Omit<Review, "product"> & {
  product?: { name?: string | null } | null;
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";

const Stars = ({ rating }: { rating: number }) => (
  <div className="mb-3 flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((n) => (
      <Star
        key={n}
        className={cn(
          "h-5 w-5",
          n <= rating ? "fill-amber-400 text-amber-400" : "text-line",
        )}
        aria-hidden
      />
    ))}
    <span className="sr-only">{rating} out of 5 stars</span>
  </div>
);

const Testimonials = () => {
  const { data, isLoading } = useSWR("get/reviews", getReviewsWithProduct);
  const reviews = ((data ?? []) as ReviewWithProduct[]).slice(0, 3);

  if (!isLoading && reviews.length === 0) return null;

  return (
    <section className={`${containerClass} pb-12 pt-9`}>
      <SectionHeader title="Loved by our customers" />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {isLoading ?
          Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-[150px] animate-pulse rounded-brand-lg border border-line bg-cream-card"
            />
          ))
        : reviews.map((review) => {
            const name = review.userName ?? "Customer";
            return (
              <article
                key={review._id}
                className="flex items-start gap-4 rounded-brand-lg border border-line bg-white p-5"
              >
                <div
                  className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full border-2 border-line-light bg-brand-subtle text-xl font-bold text-brand-dark md:h-[88px] md:w-[88px] md:text-2xl"
                  aria-hidden
                >
                  {initials(name)}
                </div>
                <div className="min-w-0 flex-1">
                  <Stars rating={review.rating ?? 0} />
                  <p className="mb-4 line-clamp-4 text-[13px] leading-relaxed text-ink">
                    {review.comment}
                  </p>
                  <p className="text-[13px] font-bold capitalize leading-tight text-ink-dark">
                    {name}
                  </p>
                  {review.product?.name && (
                    <p className="mt-0.5 truncate text-[11px] capitalize text-ink-light">
                      on {review.product.name}
                    </p>
                  )}
                </div>
              </article>
            );
          })
        }
      </div>
    </section>
  );
};

export default Testimonials;
