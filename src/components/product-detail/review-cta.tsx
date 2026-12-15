"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ClerkLoaded, SignInButton, useUser } from "@clerk/nextjs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import ReviewForm from "@/components/review-form";

const pill =
  "inline-flex h-[34px] items-center rounded-full border border-brand px-6 text-[12px] font-semibold text-brand transition-all hover:bg-brand-subtle active:scale-[0.97]";

// "Write a review" for signed-in users, "Sign in to write a review" otherwise.
// Refreshes the page after a successful review so it shows up straight away.
const ReviewCta = ({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) => {
  const { user } = useUser();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <ClerkLoaded>
      {user ?
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <button type="button" className={pill}>
              Write a review
            </button>
          </DialogTrigger>
          <DialogContent className="rounded-brand-lg">
            <DialogHeader>
              <DialogTitle className="text-ink-dark">
                Write a review
              </DialogTitle>
              <p className="text-sm capitalize text-ink-light">{productName}</p>
            </DialogHeader>
            <ReviewForm
              productId={productId}
              onSuccess={() => {
                setOpen(false);
                router.refresh();
              }}
            />
          </DialogContent>
        </Dialog>
      : <SignInButton>
          <button type="button" className={pill}>
            Sign in to write a review
          </button>
        </SignInButton>
      }
    </ClerkLoaded>
  );
};

export default ReviewCta;
