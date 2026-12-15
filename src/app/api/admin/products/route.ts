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
import type { AdminProduct } from "@/lib/admin-types";
import {
  getAdminProductByIdQuery,
  getAdminProductsQuery,
} from "@/lib/sanityQueries";

const ProductPayloadSchema = z.object({
  id: sanityIdSchema.optional(),
  name: z
    .string()
    .trim()
    .min(1, "Product name is required")
    .max(200, "Product name is too long"),
  slug: slugSchema,
  price: z.coerce.number().finite().min(0, "Price must be 0 or more"),
  discountPrice: z
    .union([
      z.literal(""),
      z.coerce.number().finite().min(0, "Discount price must be 0 or more"),
    ])
    .optional()
    .default(""),
  stock: z.coerce
    .number()
    .int("Stock must be a whole number")
    .min(0, "Stock must be 0 or more"),
  size: z
    .string()
    .trim()
    .max(20, "Size must be 20 characters or less")
    .optional()
    .default(""),
  description: z.string().trim().max(5000).optional().default(""),
  brandId: z
    .union([z.literal(""), sanityIdSchema])
    .optional()
    .default(""),
  categoryIds: z
    .array(sanityIdSchema)
    .min(1, "Select at least one category")
    .max(50),
  topSales: z.boolean().default(false),
  featuredProduct: z.boolean().default(false),
  newArrival: z.boolean().default(false),
});

function parseProductFormData(formData: FormData) {
  const rawCategories = formData.get("categoryIds");
  let categoryIds: unknown = [];
  if (typeof rawCategories === "string") {
    try {
      categoryIds = JSON.parse(rawCategories);
    } catch {
      categoryIds = [];
    }
  }

  const boolField = (key: string) => formData.get(key) === "true";

  const parsed = ProductPayloadSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug"),
    price: formData.get("price"),
    discountPrice: formData.get("discountPrice") ?? "",
    stock: formData.get("stock"),
    size: formData.get("size") ?? "",
    description: formData.get("description") ?? "",
    brandId: formData.get("brandId") ?? "",
    categoryIds,
    topSales: boolField("topSales"),
    featuredProduct: boolField("featuredProduct"),
    newArrival: boolField("newArrival"),
  });

  const imageEntry = formData.get("image");
  const imageFile =
    imageEntry instanceof File && imageEntry.size > 0 ? imageEntry : null;

  return { parsed, imageFile };
}

async function verifyReferences(
  categoryIds: string[],
  brandId: string,
): Promise<string | null> {
  const uniqueCategories = [...new Set(categoryIds)];
  const foundCats = await backClient.fetch<number>(
    `count(*[_type == "category" && _id in $ids])`,
    { ids: uniqueCategories },
  );
  if (foundCats !== uniqueCategories.length) {
    return "One or more selected categories do not exist.";
  }

  if (brandId) {
    const foundBrand = await backClient.fetch<{ _id: string } | null>(
      `*[_type == "brands" && _id == $brandId][0]{ _id }`,
      { brandId },
    );
    if (!foundBrand) {
      return "Selected brand does not exist.";
    }
  }

  return null;
}

export async function GET() {
  const userId = await requireAdminAuth();
  if (!userId) return adminErrorResponse(401, "Sign in to view products");

  try {
    const products = await backClient.fetch<AdminProduct[]>(
      getAdminProductsQuery,
    );
    return NextResponse.json({ success: true, products: products ?? [] });
  } catch (error) {
    console.error("admin products GET failed:", error);
    return adminErrorResponse(500, "Unable to load products");
  }
}

export async function POST(req: Request) {
  const userId = await requireAdminAuth();
  if (!userId) return adminErrorResponse(401, "Sign in to add products");

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return adminErrorResponse(400, "Request must be multipart form data");
  }

  const { parsed, imageFile } = parseProductFormData(formData);
  if (!parsed.success) {
    return adminErrorResponse(
      400,
      "Invalid product details",
      z.flattenError(parsed.error).fieldErrors,
    );
  }
  if (
    typeof parsed.data.discountPrice === "number" &&
    parsed.data.discountPrice >= parsed.data.price
  ) {
    return adminErrorResponse(400, "Invalid product details", {
      discountPrice: ["Discount price must be lower than the original price."],
    });
  }
  if (!imageFile) {
    return adminErrorResponse(400, "Please upload a product image");
  }

  const data = parsed.data;
  const uniqueCategories = [...new Set(data.categoryIds)];

  try {
    if (await isSlugTaken("product", data.slug)) {
      return adminErrorResponse(
        409,
        `A product with slug "${data.slug}" already exists`,
      );
    }

    const refError = await verifyReferences(uniqueCategories, data.brandId);
    if (refError) return adminErrorResponse(400, refError);

    const imageField = await uploadSanityImage(imageFile);

    const created = await backClient.create({
      _type: "product",
      name: data.name,
      slug: { _type: "slug", current: data.slug },
      price: data.price,
      ...(typeof data.discountPrice === "number" ?
        { discountPrice: data.discountPrice }
      : {}),
      stock: data.stock,
      ...(data.size ? { size: data.size } : {}),
      ...(data.description ? { description: data.description } : {}),
      image: imageField,
      topSales: data.topSales,
      featuredProduct: data.featuredProduct,
      newArrival: data.newArrival,
      categories: uniqueCategories.map((refId) => ({
        _key: crypto.randomUUID(),
        _type: "reference",
        _ref: refId,
      })),
      ...(data.brandId ?
        { brand: { _type: "reference", _ref: data.brandId } }
      : {}),
    });

    const product = await backClient.fetch<AdminProduct | null>(
      getAdminProductByIdQuery,
      { id: created._id },
    );

    return NextResponse.json({ success: true, product }, { status: 201 });
  } catch (error) {
    if (error instanceof AdminUploadError) {
      return adminErrorResponse(error.status, error.message);
    }
    console.error("admin products POST failed:", error);
    return adminErrorResponse(500, "Unable to create product");
  }
}

export async function PATCH(req: Request) {
  const userId = await requireAdminAuth();
  if (!userId) return adminErrorResponse(401, "Sign in to update products");

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return adminErrorResponse(400, "Request must be multipart form data");
  }

  const { parsed, imageFile } = parseProductFormData(formData);
  if (!parsed.success || !parsed.data.id) {
    return adminErrorResponse(
      400,
      "Invalid product update details",
      parsed.success ? undefined : z.flattenError(parsed.error).fieldErrors,
    );
  }
  if (
    typeof parsed.data.discountPrice === "number" &&
    parsed.data.discountPrice >= parsed.data.price
  ) {
    return adminErrorResponse(400, "Invalid product update details", {
      discountPrice: ["Discount price must be lower than the original price."],
    });
  }

  const data = parsed.data;
  const productId = data.id!;
  const uniqueCategories = [...new Set(data.categoryIds)];

  try {
    const existing = await backClient.fetch<{ _id: string } | null>(
      `*[_type == "product" && _id == $id][0]{ _id }`,
      { id: productId },
    );
    if (!existing) {
      return adminErrorResponse(404, "Product not found");
    }

    if (await isSlugTaken("product", data.slug, productId)) {
      return adminErrorResponse(
        409,
        `Another product already uses slug "${data.slug}"`,
      );
    }

    const refError = await verifyReferences(uniqueCategories, data.brandId);
    if (refError) return adminErrorResponse(400, refError);

    let uploadedImage: SanityImageField | undefined;
    if (imageFile) {
      uploadedImage = await uploadSanityImage(imageFile);
    }

    const setFields: Record<string, unknown> = {
      name: data.name,
      slug: { _type: "slug", current: data.slug },
      price: data.price,
      stock: data.stock,
      topSales: data.topSales,
      featuredProduct: data.featuredProduct,
      newArrival: data.newArrival,
      categories: uniqueCategories.map((refId) => ({
        _key: crypto.randomUUID(),
        _type: "reference",
        _ref: refId,
      })),
    };

    const unsetFields: string[] = [];
    if (typeof data.discountPrice === "number") {
      setFields.discountPrice = data.discountPrice;
    } else {
      unsetFields.push("discountPrice");
    }
    if (data.size) setFields.size = data.size;
    else unsetFields.push("size");

    if (data.description) setFields.description = data.description;
    else unsetFields.push("description");

    if (data.brandId) {
      setFields.brand = { _type: "reference", _ref: data.brandId };
    } else {
      unsetFields.push("brand");
    }

    if (uploadedImage) {
      setFields.image = uploadedImage;
    }

    let patch = backClient.patch(productId).set(setFields);
    if (unsetFields.length > 0) {
      patch = patch.unset(unsetFields);
    }
    await patch.commit();

    const product = await backClient.fetch<AdminProduct | null>(
      getAdminProductByIdQuery,
      { id: productId },
    );

    return NextResponse.json({ success: true, product });
  } catch (error) {
    if (error instanceof AdminUploadError) {
      return adminErrorResponse(error.status, error.message);
    }
    console.error("admin products PATCH failed:", error);
    return adminErrorResponse(500, "Unable to update product");
  }
}
