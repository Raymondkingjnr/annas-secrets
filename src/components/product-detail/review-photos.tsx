"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReviewImage } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

// Thumbnails under a review; tapping one opens the photo full size.
export default function ReviewPhotos({
  images,
  reviewerName,
}: {
  images: ReviewImage[];
  reviewerName: string;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const count = images.length;
  if (count === 0) return null;

  const current = openIndex === null ? null : images[openIndex];
  const step = (delta: number) =>
    setOpenIndex((i) => (i === null ? null : (i + delta + count) % count));
  const altFor = (i: number) =>
    `Photo ${i + 1} of ${count} from ${reviewerName}'s review`;

  return (
    <>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Review photos">
        {images.map((image, i) => (
          <li key={image._key}>
            <button
              type="button"
              onClick={() => setOpenIndex(i)}
              aria-label={`View ${altFor(i).toLowerCase()}`}
              className="relative block h-16 w-16 overflow-hidden rounded-brand-sm border border-line bg-cream-page transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 md:h-20 md:w-20"
            >
              <Image
                src={image.url}
                alt=""
                fill
                sizes="80px"
                placeholder={image.lqip ? "blur" : "empty"}
                blurDataURL={image.lqip ?? undefined}
                className="object-cover"
              />
            </button>
          </li>
        ))}
      </ul>

      <Dialog
        open={current !== null}
        onOpenChange={(open) => {
          if (!open) setOpenIndex(null);
        }}
      >
        <DialogContent
          className="max-w-3xl border-line bg-white p-3 sm:p-4"
          onKeyDown={(e) => {
            if (count < 2) return;
            if (e.key === "ArrowRight") step(1);
            if (e.key === "ArrowLeft") step(-1);
          }}
        >
          <DialogTitle className="sr-only">
            Photos from {reviewerName}&apos;s review
          </DialogTitle>
          <DialogDescription className="sr-only">
            {count > 1 ? "Use the arrow buttons or arrow keys to browse." : ""}
          </DialogDescription>

          {current && openIndex !== null && (
            <div className="relative">
              <div className="relative h-[70vh] w-full overflow-hidden rounded-brand-md bg-cream-page">
                <Image
                  src={current.url}
                  alt={altFor(openIndex)}
                  fill
                  sizes="(max-width: 768px) 100vw, 768px"
                  placeholder={current.lqip ? "blur" : "empty"}
                  blurDataURL={current.lqip ?? undefined}
                  className="object-contain"
                />
              </div>

              {count > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous photo"
                    className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-dark shadow-brand-md hover:bg-white"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next photo"
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-dark shadow-brand-md hover:bg-white"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden />
                  </button>
                  <div className="mt-3 flex justify-center gap-1.5">
                    {images.map((image, i) => (
                      <span
                        key={image._key}
                        className={cn(
                          "h-1.5 rounded-full transition-all",
                          i === openIndex ? "w-5 bg-brand" : "w-1.5 bg-line",
                        )}
                        aria-hidden
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
