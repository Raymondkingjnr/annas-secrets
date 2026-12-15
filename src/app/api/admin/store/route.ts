import { NextResponse } from "next/server";
import { z } from "zod";
import backClient from "@/lib/backendClient";
import {
  adminErrorResponse,
  requireAdminAuth,
  sanityIdSchema,
} from "@/lib/admin-api";
import type { AdminBankAccount } from "@/lib/admin-types";

const StoreMutationSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("updateFee"),
    doorstepDeliveryFee: z.number().finite().min(0).max(1_000_000),
  }),
  z.object({
    action: z.literal("toggleBank"),
    id: sanityIdSchema,
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal("saveBank"),
    id: sanityIdSchema.optional(),
    accountName: z.string().trim().min(1).max(80),
    bankName: z.string().trim().min(1).max(60),
    accountNumber: z
      .string()
      .trim()
      .regex(/^\d{10}$/, "Account number must be a 10-digit NUBAN number"),
    isActive: z.boolean(),
    sortOrder: z.number().finite(),
  }),
]);

export async function PATCH(req: Request) {
  const userId = await requireAdminAuth();
  if (!userId) {
    return adminErrorResponse(401, "Sign in to update store settings");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return adminErrorResponse(400, "Request body must be JSON");
  }

  const parsed = StoreMutationSchema.safeParse(body);
  if (!parsed.success) {
    return adminErrorResponse(
      400,
      "Invalid store update request",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  const payload = parsed.data;

  try {
    if (payload.action === "updateFee") {
      await backClient.createIfNotExists({
        _id: "storeSettings",
        _type: "storeSettings",
        doorstepDeliveryFee: payload.doorstepDeliveryFee,
      });
      const updated = await backClient
        .patch("storeSettings")
        .set({ doorstepDeliveryFee: payload.doorstepDeliveryFee })
        .commit({ returnDocuments: true });

      return NextResponse.json({
        success: true,
        doorstepDeliveryFee: updated.doorstepDeliveryFee as number,
      });
    }

    if (payload.action === "toggleBank") {
      const existing = await backClient.fetch<{ _id: string } | null>(
        `*[_type == "bankAccount" && _id == $id][0]{ _id }`,
        { id: payload.id },
      );
      if (!existing) {
        return adminErrorResponse(404, "Bank account not found");
      }

      const updated = await backClient
        .patch(payload.id)
        .set({ isActive: payload.isActive })
        .commit({ returnDocuments: true });

      const bankAccount: AdminBankAccount = {
        _id: updated._id,
        accountName: (updated.accountName as string) ?? null,
        bankName: (updated.bankName as string) ?? null,
        accountNumber: (updated.accountNumber as string) ?? null,
        isActive: (updated.isActive as boolean) ?? true,
        sortOrder: (updated.sortOrder as number) ?? 0,
      };

      return NextResponse.json({ success: true, bankAccount });
    }

    // saveBank (create or update)
    const fields = {
      accountName: payload.accountName,
      bankName: payload.bankName,
      accountNumber: payload.accountNumber,
      isActive: payload.isActive,
      sortOrder: payload.sortOrder,
    };

    if (payload.id) {
      const existing = await backClient.fetch<{ _id: string } | null>(
        `*[_type == "bankAccount" && _id == $id][0]{ _id }`,
        { id: payload.id },
      );
      if (!existing) {
        return adminErrorResponse(404, "Bank account not found");
      }

      const updated = await backClient
        .patch(payload.id)
        .set(fields)
        .commit({ returnDocuments: true });

      const bankAccount: AdminBankAccount = {
        _id: updated._id,
        accountName: (updated.accountName as string) ?? null,
        bankName: (updated.bankName as string) ?? null,
        accountNumber: (updated.accountNumber as string) ?? null,
        isActive: (updated.isActive as boolean) ?? true,
        sortOrder: (updated.sortOrder as number) ?? 0,
      };

      return NextResponse.json({ success: true, bankAccount });
    }

    const created = await backClient.create({
      _type: "bankAccount",
      ...fields,
    });

    const bankAccount: AdminBankAccount = {
      _id: created._id,
      accountName: (created.accountName as string) ?? null,
      bankName: (created.bankName as string) ?? null,
      accountNumber: (created.accountNumber as string) ?? null,
      isActive: (created.isActive as boolean) ?? true,
      sortOrder: (created.sortOrder as number) ?? 0,
    };

    return NextResponse.json({ success: true, bankAccount }, { status: 201 });
  } catch (error) {
    console.error("admin store PATCH failed:", error);
    return adminErrorResponse(500, "Unable to update store settings");
  }
}
