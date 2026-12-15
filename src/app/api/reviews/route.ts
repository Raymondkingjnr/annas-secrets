import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { z } from "zod";
import backClient from "@/lib/backendClient";
import {
  AdminUploadError,
  sanityIdSchema,
  uploadSanityImage,
  type SanityImageField,
} from "@/lib/admin-api";
import {
  MAX_REVIEW_IMAGES,
  MAX_REVIEW_IMAGE_BYTES,
  REVIEW_IMAGE_TYPES,
} from "@/lib/review-images";

const ReviewSchema = z.object({
  productId: sanityIdSchema,
  rating: z.coerce
    .number()
    .int("Rating must be a whole number")
    .min(1, "Please select a star rating")
    .max(5, "Rating must be 1–5"),
  comment: z
    .string()
    .trim()
    .min(1, "Please write your review")
    .max(2000, "Review must be 2000 characters or less"),
});

const errorResponse = (status: number, error: string) =>
  NextResponse.json({ error }, { status });

const displayName = (user: Awaited<ReturnType<typeof currentUser>>): string => {
  const name =
    user?.firstName?.trim() ||
    user?.fullName?.trim() ||
    user?.username?.trim() ||
    "Customer";
  return name.slice(0, 80);
};

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return errorResponse(401, "You need to sign in first");

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return errorResponse(400, "Request must be multipart form data");
  }

  const parsed = ReviewSchema.safeParse({
    productId: formData.get("productId"),
    rating: formData.get("rating"),
    comment: formData.get("comment"),
  });
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message;
    return errorResponse(400, first ?? "Invalid review");
  }

  const files = formData
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (files.length > MAX_REVIEW_IMAGES) {
    return errorResponse(400, `You can add up to ${MAX_REVIEW_IMAGES} photos`);
  }
  for (const file of files) {
    if (!REVIEW_IMAGE_TYPES.includes(file.type)) {
      return errorResponse(400, "Photos must be JPG, PNG or WebP");
    }
    if (file.size > MAX_REVIEW_IMAGE_BYTES) {
      return errorResponse(400, "Each photo must be 2 MB or smaller");
    }
  }

  const { productId, rating, comment } = parsed.data;

  try {
    const [product, existingReview] = await Promise.all([
      backClient.fetch<{ _id: string } | null>(
        `*[_type == "product" && _id == $productId][0]{ _id }`,
        { productId },
      ),
      backClient.fetch<{ _id: string } | null>(
        `*[_type == "review" && product._ref == $productId && userId == $userId][0]{ _id }`,
        { productId, userId },
      ),
    ]);

    if (!product) return errorResponse(404, "Product not found");
    if (existingReview) {
      return errorResponse(409, "You already reviewed this product");
    }

    const user = await currentUser();

    // Upload photos first; if anything after this fails, remove them again.
    const uploaded: SanityImageField[] = [];
    try {
      for (const file of files) {
        uploaded.push(await uploadSanityImage(file));
      }

      const review = await backClient.create({
        _type: "review",
        product: { _type: "reference", _ref: productId },
        userId,
        userName: displayName(user),
        rating,
        comment,
        ...(uploaded.length > 0 ?
          {
            images: uploaded.map((image) => ({
              ...image,
              _key: crypto.randomUUID(),
            })),
          }
        : {}),
        createdAt: new Date().toISOString(),
      });

      return NextResponse.json(
        { success: true, id: review._id },
        { status: 201 },
      );
    } catch (error) {
      await Promise.allSettled(
        uploaded.map((image) => backClient.delete(image.asset._ref)),
      );
      throw error;
    }
  } catch (error) {
    if (error instanceof AdminUploadError) {
      return errorResponse(error.status, error.message);
    }
    console.error("review POST failed:", error);
    return errorResponse(500, "Couldn't save your review. Please try again.");
  }
}
