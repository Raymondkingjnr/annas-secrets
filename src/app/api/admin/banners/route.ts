import { NextResponse } from "next/server";
import { z } from "zod";
import backClient from "@/lib/backendClient";
import {
  AdminUploadError,
  adminErrorResponse,
  requireAdminAuth,
  sanityIdSchema,
  uploadSanityImage,
} from "@/lib/admin-api";
import type { AdminBanner } from "@/lib/admin-types";
import { getAdminBannerByIdQuery } from "@/lib/sanityQueries";

// Limits match schemaTypes/banner.ts.
const BannerPayloadSchema = z.object({
  id: sanityIdSchema.optional(),
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(80, "Title must be 80 characters or less"),
  description: z
    .string()
    .trim()
    .max(200, "Description must be 200 characters or less")
    .optional()
    .default(""),
  alt: z
    .string()
    .trim()
    .max(120, "Alt text must be 120 characters or less")
    .optional()
    .default(""),
  isActive: z.boolean(),
  sortOrder: z.coerce
    .number()
    .int("Order must be a whole number")
    .min(0, "Order must be 0 or more")
    .max(999, "Order must be 999 or less"),
});

const DeleteSchema = z.object({ id: sanityIdSchema });

function parseBannerFormData(formData: FormData) {
  const parsed = BannerPayloadSchema.safeParse({
    id: formData.get("id") || undefined,
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    alt: formData.get("alt") ?? "",
    isActive: formData.get("isActive") !== "false",
    sortOrder: formData.get("sortOrder") ?? 0,
  });

  const imageEntry = formData.get("image");
  const imageFile =
    imageEntry instanceof File && imageEntry.size > 0 ? imageEntry : null;

  return { parsed, imageFile };
}

async function readFormData(req: Request): Promise<FormData | null> {
  try {
    return await req.formData();
  } catch {
    return null;
  }
}

async function bannerExists(id: string): Promise<boolean> {
  const existing = await backClient.fetch<{ _id: string } | null>(
    `*[_type == "banner" && _id == $id][0]{ _id }`,
    { id },
  );
  return Boolean(existing);
}

export async function POST(req: Request) {
  const userId = await requireAdminAuth();
  if (!userId) return adminErrorResponse(401, "Sign in to add banners");

  const formData = await readFormData(req);
  if (!formData) {
    return adminErrorResponse(400, "Request must be multipart form data");
  }

  const { parsed, imageFile } = parseBannerFormData(formData);
  if (!parsed.success) {
    return adminErrorResponse(
      400,
      "Invalid banner details",
      z.flattenError(parsed.error).fieldErrors,
    );
  }
  if (!imageFile) {
    return adminErrorResponse(400, "Please upload a banner image");
  }

  const data = parsed.data;

  try {
    const imageField = await uploadSanityImage(imageFile);

    const created = await backClient.create({
      _type: "banner",
      title: data.title,
      ...(data.description ? { description: data.description } : {}),
      image: {
        ...imageField,
        ...(data.alt ? { alt: data.alt } : {}),
      },
      isActive: data.isActive,
      sortOrder: data.sortOrder,
    });

    const banner = await backClient.fetch<AdminBanner | null>(
      getAdminBannerByIdQuery,
      { id: created._id },
    );

    return NextResponse.json({ success: true, banner }, { status: 201 });
  } catch (error) {
    if (error instanceof AdminUploadError) {
      return adminErrorResponse(error.status, error.message);
    }
    console.error("admin banners POST failed:", error);
    return adminErrorResponse(500, "Unable to create banner");
  }
}

export async function PATCH(req: Request) {
  const userId = await requireAdminAuth();
  if (!userId) return adminErrorResponse(401, "Sign in to update banners");

  const formData = await readFormData(req);
  if (!formData) {
    return adminErrorResponse(400, "Request must be multipart form data");
  }

  const { parsed, imageFile } = parseBannerFormData(formData);
  if (!parsed.success || !parsed.data.id) {
    return adminErrorResponse(
      400,
      "Invalid banner update details",
      parsed.success ? undefined : z.flattenError(parsed.error).fieldErrors,
    );
  }

  const data = parsed.data;
  const bannerId = parsed.data.id;

  try {
    if (!(await bannerExists(bannerId))) {
      return adminErrorResponse(404, "Banner not found");
    }

    const setFields: Record<string, unknown> = {
      title: data.title,
      isActive: data.isActive,
      sortOrder: data.sortOrder,
    };
    const unsetFields: string[] = [];

    if (data.description) setFields.description = data.description;
    else unsetFields.push("description");

    if (imageFile) {
      // A new image replaces the whole field, so carry the alt text over.
      const uploaded = await uploadSanityImage(imageFile);
      setFields.image = { ...uploaded, ...(data.alt ? { alt: data.alt } : {}) };
    } else if (data.alt) {
      setFields["image.alt"] = data.alt;
    } else {
      unsetFields.push("image.alt");
    }

    let patch = backClient.patch(bannerId).set(setFields);
    if (unsetFields.length > 0) patch = patch.unset(unsetFields);
    await patch.commit();

    const banner = await backClient.fetch<AdminBanner | null>(
      getAdminBannerByIdQuery,
      { id: bannerId },
    );

    return NextResponse.json({ success: true, banner });
  } catch (error) {
    if (error instanceof AdminUploadError) {
      return adminErrorResponse(error.status, error.message);
    }
    console.error("admin banners PATCH failed:", error);
    return adminErrorResponse(500, "Unable to update banner");
  }
}

export async function DELETE(req: Request) {
  const userId = await requireAdminAuth();
  if (!userId) return adminErrorResponse(401, "Sign in to delete banners");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return adminErrorResponse(400, "Request body must be JSON");
  }

  const parsed = DeleteSchema.safeParse(body);
  if (!parsed.success) {
    return adminErrorResponse(400, "Invalid banner id");
  }

  const { id } = parsed.data;

  try {
    if (!(await bannerExists(id))) {
      return adminErrorResponse(404, "Banner not found");
    }

    // Also remove any unpublished Studio edit so it can't come back.
    await backClient.transaction().delete(id).delete(`drafts.${id}`).commit();

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("admin banners DELETE failed:", error);
    return adminErrorResponse(500, "Unable to delete banner");
  }
}
