"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, X } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import {
  MAX_REVIEW_IMAGES,
  ReviewImageError,
  prepareReviewImage,
} from "@/lib/review-images";
import StarRating from "./star-ratings";

const COMMENT_MAX = 2000;

type PickedPhoto = { id: string; file: File; previewUrl: string };

export default function ReviewForm({
  productId,
  onSuccess,
}: {
  productId: string;
  onSuccess: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [processing, setProcessing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Free preview URLs when the form unmounts (dialog closed).
  const photosRef = useRef<PickedPhoto[]>([]);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(
    () => () =>
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl)),
    [],
  );

  const slotsLeft = MAX_REVIEW_IMAGES - photos.length;

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (picked.length === 0) return;

    setError("");
    if (picked.length > slotsLeft) {
      toast.error(`You can add up to ${MAX_REVIEW_IMAGES} photos`);
    }

    setProcessing(true);
    const added: PickedPhoto[] = [];
    for (const file of picked.slice(0, slotsLeft)) {
      try {
        const prepared = await prepareReviewImage(file);
        added.push({
          id: crypto.randomUUID(),
          file: prepared,
          previewUrl: URL.createObjectURL(prepared),
        });
      } catch (err) {
        toast.error(
          err instanceof ReviewImageError ?
            err.message
          : `Couldn't add "${file.name}".`,
        );
      }
    }
    setPhotos((prev) => [...prev, ...added].slice(0, MAX_REVIEW_IMAGES));
    setProcessing(false);
  }

  function removePhoto(id: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  }

  async function submitReview() {
    setError("");

    if (!rating) {
      toast.error("Please select a star rating");
      return;
    }
    if (!comment.trim()) {
      toast.error("Please write your review");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.set("productId", productId);
      formData.set("rating", String(rating));
      formData.set("comment", comment.trim());
      photos.forEach((p) => formData.append("images", p.file));

      const res = await fetch("/api/reviews", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(data.error || "Something went wrong");
        return;
      }

      toast.success("Thanks for your review!");
      onSuccess();
    } catch {
      setError(
        "Couldn't reach the server. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  const busy = loading || processing;

  return (
    <div className="space-y-4">
      {/* STAR RATING */}
      <div>
        <p className="mb-1 text-sm font-medium">Your rating</p>
        <StarRating rating={rating} onChange={setRating} size={18} />
      </div>

      <div className="w-full">
        <label htmlFor="review-comment" className="sr-only">
          Your review
        </label>
        <textarea
          id="review-comment"
          placeholder="Write your review"
          value={comment}
          maxLength={COMMENT_MAX}
          onChange={(e) => setComment(e.target.value)}
          className="h-28 w-full rounded-brand-sm border border-line px-3 py-2 text-sm text-ink-dark outline-none focus:border-brand"
        />
      </div>

      {/* PHOTOS */}
      <div>
        <p className="mb-1 text-sm font-medium">
          Add photos{" "}
          <span className="font-normal text-ink-light">
            (optional, up to {MAX_REVIEW_IMAGES})
          </span>
        </p>
        <div className="flex flex-wrap gap-2">
          {photos.map((photo, i) => (
            <div
              key={photo.id}
              className="relative h-16 w-16 overflow-hidden rounded-brand-sm border border-line bg-cream-page"
            >
              <Image
                src={photo.previewUrl}
                alt={`Photo ${i + 1}`}
                fill
                unoptimized
                sizes="64px"
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => removePhoto(photo.id)}
                disabled={loading}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink-dark/75 text-white hover:bg-ink-dark disabled:opacity-50"
              >
                <X className="h-3 w-3" aria-hidden />
              </button>
            </div>
          ))}

          {slotsLeft > 0 && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy}
              className="flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-brand-sm border border-dashed border-line text-[10px] font-semibold text-ink-light transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-50"
            >
              {processing ?
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              : <ImagePlus className="h-4 w-4" aria-hidden />}
              {processing ? "Adding" : "Add"}
            </button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFiles}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}

      <Button
        onClick={submitReview}
        disabled={busy}
        className="bg-brand text-white hover:bg-brand-hover"
      >
        {loading ? "Submitting..." : "Submit Review"}
      </Button>
    </div>
  );
}
