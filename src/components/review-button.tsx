"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import ReviewForm from "./review-form";

export default function ReviewButton({
  productId,
  productName,
}: {
  productId: string;
  productName?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button
            type="button"
            className="flex h-8 items-center gap-1.5 rounded-[8px] border border-brand/40 bg-brand-subtle px-3 text-[12px] font-semibold text-brand transition-colors hover:border-brand hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <Star className="h-3.5 w-3.5" aria-hidden />
            Review
          </button>
        </DialogTrigger>

        <DialogContent className=" rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-ink-dark">Write a review</DialogTitle>
            {productName && (
              <p className="text-[13px] capitalize text-ink-light">
                {productName}
              </p>
            )}
          </DialogHeader>

          <ReviewForm productId={productId} onSuccess={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
