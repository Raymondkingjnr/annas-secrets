import "server-only";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import backClient from "./backendClient";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export const sanityIdSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-][A-Za-z0-9._-]{0,127}$/, "Invalid document id")
  .refine((id) => !id.startsWith("drafts."), "Invalid document id");

export const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug is required")
  .max(96, "Slug must be 96 characters or less")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug may only use lowercase letters, numbers, and hyphens",
  );

export type SanityImageField = {
  _type: "image";
  asset: {
    _type: "reference";
    _ref: string;
  };
};

export const adminErrorResponse = (
  status: number,
  error: string,
  details?: unknown,
) => NextResponse.json({ success: false, error, details }, { status });

/**
 * Temporary/dev guard: allows any signed-in Clerk user.
 * Restrict to explicit admin emails/userIds or Clerk roles before production.
 */
export async function requireAdminAuth(): Promise<string | null> {
  const { userId } = await auth();
  return userId ?? null;
}

/**
 * Checks whether another Sanity document of the given type already uses `slug`.
 */
export async function isSlugTaken(
  type: "product" | "category" | "brands",
  slug: string,
  excludeId?: string,
): Promise<boolean> {
  const match = await backClient.fetch<{ _id: string } | null>(
    `*[_type == $type && slug.current == $slug && _id != $excludeId][0]{ _id }`,
    { type, slug, excludeId: excludeId ?? "" },
  );
  return Boolean(match);
}

/**
 * Validates and uploads an image File from FormData into Sanity assets.
 */
export async function uploadSanityImage(file: File): Promise<SanityImageField> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new AdminUploadError(
      "Upload a JPEG, PNG, WebP, GIF, or AVIF image.",
      400,
    );
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    throw new AdminUploadError("Image must be 5 MB or smaller.", 400);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const asset = await backClient.assets.upload("image", buffer, {
    filename: file.name || "upload.png",
    contentType: file.type,
  });

  return {
    _type: "image",
    asset: {
      _type: "reference",
      _ref: asset._id,
    },
  };
}

export class AdminUploadError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
