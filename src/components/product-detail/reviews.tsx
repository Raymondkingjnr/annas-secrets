import { Star } from "lucide-react";
import type { ProductDetailReview } from "@/lib/api";
import RatingStars from "./rating-stars";
import ReviewPhotos from "./review-photos";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";

const formatDate = (value: string | null) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : (
      d.toLocaleDateString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    );
};

export function summarizeReviews(reviews: ProductDetailReview[]) {
  const rated = reviews.filter((r) => typeof r.rating === "number");
  const count = rated.length;
  const average =
    count ? rated.reduce((sum, r) => sum + (r.rating ?? 0), 0) / count : 0;
  const breakdown = [5, 4, 3, 2, 1].map((stars) => {
    const n = rated.filter((r) => Math.round(r.rating ?? 0) === stars).length;
    return { stars, percent: count ? Math.round((n / count) * 100) : 0 };
  });
  return { count, average, breakdown };
}

// Big average + 5→1 bar chart.
export const ReviewSummary = ({
  reviews,
}: {
  reviews: ProductDetailReview[];
}) => {
  const { count, average, breakdown } = summarizeReviews(reviews);
  return (
    <div className="flex flex-col items-start gap-6 sm:flex-row">
      <div className="shrink-0">
        <p className="text-[50px] font-bold leading-none tracking-tight text-ink-dark md:text-[55px]">
          {average.toFixed(1)}
        </p>
        <RatingStars rating={average} className="mt-1" />
        <p className="mt-2 text-[11px] text-ink-light">
          Based on {count} {count === 1 ? "review" : "reviews"}
        </p>
      </div>
      <div className="w-full flex-1 space-y-2 pt-1">
        {breakdown.map(({ stars, percent }) => (
          <div key={stars} className="flex items-center gap-2">
            <span className="w-2 shrink-0 text-[10px] text-ink">{stars}</span>
            <Star
              className="h-3.5 w-3.5 shrink-0 fill-amber-400/70 text-amber-400/70"
              aria-hidden
            />
            <div
              className="h-[6px] flex-1 overflow-hidden rounded-full bg-cream-card"
              role="meter"
              aria-label={`${stars} star reviews`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
            >
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-700"
                style={{ width: `${percent}%` }}
              />
            </div>
            <span className="w-7 shrink-0 text-right text-[10px] text-ink-light">
              {percent}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ReviewList = ({
  reviews,
  emptyText = "No reviews yet. Be the first to review this product.",
}: {
  reviews: ProductDetailReview[];
  emptyText?: string;
}) => {
  if (reviews.length === 0) {
    return <p className="text-[13px] text-ink-light">{emptyText}</p>;
  }
  return (
    <ul className="space-y-4">
      {reviews.map((review) => {
        const name = review.userName || "Customer";
        return (
          <li
            key={review._id}
            className="flex items-start gap-4 rounded-brand-lg border border-line bg-white p-4 md:p-5"
          >
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-line-light bg-brand-subtle text-base font-bold text-brand-dark md:h-14 md:w-14"
              aria-hidden
            >
              {initials(name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] font-bold capitalize text-ink-dark">
                  {name}
                </p>
                <span className="text-[11px] text-ink-light">
                  {formatDate(review.createdAt)}
                </span>
              </div>
              <RatingStars
                rating={review.rating ?? 0}
                className="mt-1"
                starClassName="h-4 w-4"
              />
              {review.comment && (
                <p className="mt-2 break-words text-[13px] leading-relaxed text-ink">
                  {review.comment}
                </p>
              )}
              {review.images && review.images.length > 0 && (
                <ReviewPhotos images={review.images} reviewerName={name} />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
};
