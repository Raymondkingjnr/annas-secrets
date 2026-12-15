import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import backClient from "@/lib/backendClient";
import { deliveryFeeFor, resolveDoorstepFee } from "@/lib/delivery";
import { getStoreSettingsQuery } from "@/lib/sanityQueries";

// Orders are paid by direct bank transfer and confirmed manually, so this route
// only records a *pending* order. The server owns everything that matters:
// who the customer is (Clerk), what each product costs (Sanity), the total, and
// the stock decrement. The client only says which products, how many, and where.

const MAX_LINE_ITEMS = 50;
const MAX_QUANTITY = 99;

const OrderRequestSchema = z.object({
  products: z
    .array(
      z.object({
        productId: z
          .string()
          .trim()
          .regex(/^[A-Za-z0-9_-][A-Za-z0-9._-]{0,127}$/, "Invalid product id")
          .refine((id) => !id.startsWith("drafts."), "Invalid product id"),
        quantity: z.number().int().min(1).max(MAX_QUANTITY),
      }),
    )
    .min(1, "Your cart is empty")
    .max(MAX_LINE_ITEMS),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s()-]{7,20}$/, "Enter a valid phone number"),
  address: z.string().trim().min(5, "Enter your delivery address").max(500),
  deliveryMethod: z.enum(["doorstep", "pickup"]).default("doorstep"),
});

type StockRow = {
  _id: string;
  _rev: string;
  name: string | null;
  price: number | null;
  discountPrice: number | null;
  stock: number | null;
};

const errorResponse = (status: number, error: string, details?: unknown) =>
  NextResponse.json({ success: false, error, details }, { status });

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return errorResponse(401, "You need to sign in to place an order");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse(400, "Request body must be JSON");
  }

  const parsed = OrderRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      400,
      "Invalid order details",
      z.flattenError(parsed.error).fieldErrors,
    );
  }
  const { phone, address, deliveryMethod } = parsed.data;

  // Merge duplicate lines for the same product.
  const quantities = new Map<string, number>();
  for (const line of parsed.data.products) {
    quantities.set(
      line.productId,
      (quantities.get(line.productId) ?? 0) + line.quantity,
    );
  }

  const user = await currentUser();
  const email =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses?.[0]?.emailAddress;
  if (!email) {
    return errorResponse(400, "Your account has no email address");
  }
  const customerName =
    user?.fullName ?? user?.firstName ?? user?.username ?? "";

  try {
    const productIds = [...quantities.keys()];
    const [rows, settings] = await Promise.all([
      backClient.fetch<StockRow[]>(
        `*[_type == "product" && _id in $productIds]{ _id, _rev, name, price, discountPrice, stock }`,
        { productIds },
      ),
      backClient.fetch<{ doorstepDeliveryFee?: number } | null>(
        getStoreSettingsQuery,
      ),
    ]);
    const byId = new Map(rows.map((row) => [row._id, row]));

    let totalPrice = 0;
    for (const [productId, quantity] of quantities) {
      const row = byId.get(productId);
      if (!row || typeof row.price !== "number" || row.price < 0) {
        return errorResponse(
          400,
          "A product in your cart is no longer available",
        );
      }
      if ((row.stock ?? 0) < quantity) {
        return errorResponse(
          409,
          `Only ${row.stock ?? 0} of "${row.name ?? "this product"}" left in stock`,
        );
      }
      const effectivePrice =
        (
          typeof row.discountPrice === "number" &&
          row.discountPrice >= 0 &&
          row.discountPrice < row.price
        ) ?
          row.discountPrice
        : row.price;
      totalPrice += effectivePrice * quantity;
    }

    // Delivery fee comes from Sanity → Store settings, never from the client.
    const deliveryFee = deliveryFeeFor(
      deliveryMethod,
      resolveDoorstepFee(settings?.doorstepDeliveryFee),
    );
    totalPrice += deliveryFee;

    const orderNumber = crypto.randomUUID();
    const tx = backClient.transaction();

    // ifRevisionId makes the whole transaction fail if any product changed since
    // we read it (e.g. another order took the stock), so stock can't go negative.
    for (const [productId, quantity] of quantities) {
      const row = byId.get(productId)!;
      tx.patch(productId, (patch) =>
        patch.ifRevisionId(row._rev).dec({ stock: quantity }),
      );
    }

    tx.create({
      _type: "order",
      orderNumber,
      products: [...quantities].map(([productId, quantity]) => ({
        _key: crypto.randomUUID(),
        product: { _type: "reference", _ref: productId },
        quantity,
      })),
      totalPrice: Math.round(totalPrice * 100) / 100,
      status: "pending",
      OrderDate: new Date().toISOString(),
      clerkUserId: userId,
      email,
      customerName,
      phone,
      address,
      deliveryMethod,
      deliveryFee,
    });

    const result = await tx.commit({ returnDocuments: true });
    const order = result.find((doc) => doc._type === "order");

    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (error) {
    const statusCode = (error as { statusCode?: number })?.statusCode;
    if (statusCode === 409) {
      return errorResponse(
        409,
        "Stock changed while you were checking out. Please try again.",
      );
    }
    console.error("save-order failed:", error);
    return errorResponse(500, "Unable to save your order. Please try again.");
  }
}
