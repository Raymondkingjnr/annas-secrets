import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import backClient from "@/lib/backendClient";
import { getAdminOrders } from "@/lib/admin-orders";
import { ORDER_STATUS_VALUES } from "@/lib/order-format";

// Temporary/dev guard: any signed-in Clerk user can read and update orders.
// Before production, restrict this to explicit admin emails/userIds or Clerk metadata roles.

const UpdateOrderStatusSchema = z.object({
  orderId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-][A-Za-z0-9._-]{0,127}$/, "Invalid order id")
    .refine((id) => !id.startsWith("drafts."), "Invalid order id"),
  status: z.enum(ORDER_STATUS_VALUES),
  rev: z.string().trim().min(1).max(128).optional(),
});

const errorResponse = (status: number, error: string, details?: unknown) =>
  NextResponse.json({ success: false, error, details }, { status });

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return errorResponse(401, "Sign in to view admin orders");
  }

  try {
    const orders = await getAdminOrders();
    return NextResponse.json({ success: true, orders });
  } catch (error) {
    console.error("admin orders GET failed:", error);
    return errorResponse(500, "Unable to load orders right now");
  }
}

export async function PATCH(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return errorResponse(401, "Sign in to update orders");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse(400, "Request body must be JSON");
  }

  const parsed = UpdateOrderStatusSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      400,
      "Invalid status update request",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  const { orderId, status, rev } = parsed.data;

  try {
    const existing = await backClient.fetch<{
      _id: string;
      _rev: string;
      status: string | null;
    } | null>(
      `*[_type == "order" && _id == $orderId][0]{ _id, _rev, status }`,
      {
        orderId,
      },
    );

    if (!existing) {
      return errorResponse(404, "Order not found");
    }

    if (rev && rev !== existing._rev) {
      return errorResponse(
        409,
        "This order was updated elsewhere. Refresh to see the latest status.",
      );
    }

    const updated = await backClient
      .patch(orderId)
      .ifRevisionId(existing._rev)
      .set({ status })
      .commit({ returnDocuments: true });

    return NextResponse.json({
      success: true,
      order: {
        _id: updated._id,
        _rev: updated._rev,
        status: updated.status as string,
      },
    });
  } catch (error) {
    const statusCode = (error as { statusCode?: number })?.statusCode;
    if (statusCode === 409) {
      return errorResponse(
        409,
        "This order was updated elsewhere. Refresh to see the latest status.",
      );
    }
    console.error("admin orders PATCH failed:", error);
    return errorResponse(500, "Unable to update order status");
  }
}
