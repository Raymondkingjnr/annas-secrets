import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

type RatingStarsProps = {
  rating: number;
  className?: string;
  starClassName?: string;
};

// Read-only 5-star display. `rating` is rounded to the nearest whole star.
const RatingStars = ({
  rating,
  className,
  starClassName,
}: RatingStarsProps) => {
  const filled = Math.round(rating);
  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            "h-[22px] w-[22px]",
            n <= filled ? "fill-amber-400 text-amber-400" : "text-line",
            starClassName,
          )}
          aria-hidden
        />
      ))}
      <span className="sr-only">{rating.toFixed(1)} out of 5 stars</span>
    </div>
  );
};

export default RatingStars;
