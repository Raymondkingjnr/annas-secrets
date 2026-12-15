import { NextResponse } from "next/server";
import { z } from "zod";
import backClient from "@/lib/backendClient";
import {
  AdminUploadError,
  adminErrorResponse,
  isSlugTaken,
  requireAdminAuth,
  sanityIdSchema,
  slugSchema,
  uploadSanityImage,
  type SanityImageField,
} from "@/lib/admin-api";
import type { AdminTaxonomyItem } from "@/lib/admin-types";
import {
  getAdminBrandByIdQuery,
  getAdminCategoryByIdQuery,
} from "@/lib/sanityQueries";

const TaxonomyPayloadSchema = z.object({
  kind: z.enum(["category", "brand"]),
  id: sanityIdSchema.optional(),
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(120, "Name is too long"),
  slug: slugSchema,
});

const KIND_CONFIG = {
  category: {
    sanityType: "category" as const,
    byIdQuery: getAdminCategoryByIdQuery,
    label: "category",
  },
  brand: {
    sanityType: "brands" as const,
    byIdQuery: getAdminBrandByIdQuery,
    label: "brand",
  },
};

function parseTaxonomyFormData(formData: FormData) {
  const parsed = TaxonomyPayloadSchema.safeParse({
    kind: formData.get("kind"),
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug"),
  });

  const imageEntry = formData.get("image");
  const imageFile =
    imageEntry instanceof File && imageEntry.size > 0 ? imageEntry : null;

  return { parsed, imageFile };
}

export async function POST(req: Request) {
  const userId = await requireAdminAuth();
  if (!userId) return adminErrorResponse(401, "Sign in to create items");

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return adminErrorResponse(400, "Request must be multipart form data");
  }

  const { parsed, imageFile } = parseTaxonomyFormData(formData);
  if (!parsed.success) {
    return adminErrorResponse(
      400,
      "Invalid details",
      z.flattenError(parsed.error).fieldErrors,
    );
  }
  if (!imageFile) {
    return adminErrorResponse(400, "Please upload an image");
  }

  const { kind, name, slug } = parsed.data;
  const config = KIND_CONFIG[kind];

  try {
    if (await isSlugTaken(config.sanityType, slug)) {
      return adminErrorResponse(
        409,
        `A ${config.label} with slug "${slug}" already exists`,
      );
    }

    const imageField = await uploadSanityImage(imageFile);

    const created = await backClient.create({
      _type: config.sanityType,
      name,
      slug: { _type: "slug", current: slug },
      image: imageField,
    });

    const item = await backClient.fetch<AdminTaxonomyItem | null>(
      config.byIdQuery,
      { id: created._id },
    );

    return NextResponse.json({ success: true, item }, { status: 201 });
  } catch (error) {
    if (error instanceof AdminUploadError) {
      return adminErrorResponse(error.status, error.message);
    }
    console.error("admin taxonomy POST failed:", error);
    return adminErrorResponse(500, `Unable to create ${config.label}`);
  }
}

export async function PATCH(req: Request) {
  const userId = await requireAdminAuth();
  if (!userId) return adminErrorResponse(401, "Sign in to update items");

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return adminErrorResponse(400, "Request must be multipart form data");
  }

  const { parsed, imageFile } = parseTaxonomyFormData(formData);
  if (!parsed.success || !parsed.data.id) {
    return adminErrorResponse(
      400,
      "Invalid update details",
      parsed.success ? undefined : z.flattenError(parsed.error).fieldErrors,
    );
  }

  const { kind, id, name, slug } = parsed.data;
  const config = KIND_CONFIG[kind];

  try {
    const existing = await backClient.fetch<{ _id: string } | null>(
      `*[_type == $type && _id == $id][0]{ _id }`,
      { type: config.sanityType, id },
    );
    if (!existing) {
      return adminErrorResponse(404, `${config.label} not found`);
    }

    if (await isSlugTaken(config.sanityType, slug, id)) {
      return adminErrorResponse(
        409,
        `Another ${config.label} already uses slug "${slug}"`,
      );
    }

    let uploadedImage: SanityImageField | undefined;
    if (imageFile) {
      uploadedImage = await uploadSanityImage(imageFile);
    }

    await backClient
      .patch(id)
      .set({
        name,
        slug: { _type: "slug", current: slug },
        ...(uploadedImage ? { image: uploadedImage } : {}),
      })
      .commit();

    const item = await backClient.fetch<AdminTaxonomyItem | null>(
      config.byIdQuery,
      { id },
    );

    return NextResponse.json({ success: true, item });
  } catch (error) {
    if (error instanceof AdminUploadError) {
      return adminErrorResponse(error.status, error.message);
    }
    console.error("admin taxonomy PATCH failed:", error);
    return adminErrorResponse(500, `Unable to update ${config.label}`);
  }
}
