import { NextResponse } from "next/server";
import { adminErrorResponse, requireAdminAuth } from "@/lib/admin-api";
import { AGENT_WRITE_TYPES, agentDraftsClient } from "@/lib/admin-agent";
import { getAgentDraftsQuery } from "@/lib/sanityQueries";

export const dynamic = "force-dynamic";

type AgentDraftRow = {
  id: string;
  type: string;
  title: string;
  updatedAt: string;
  isNew: boolean;
};

/**
 * GET /api/admin/agent/drafts
 * Unpublished drafts of products, categories and brands (from the assistant or Studio).
 */
export async function GET() {
  const userId = await requireAdminAuth();
  if (!userId) return adminErrorResponse(401, "Sign in to view drafts");

  try {
    const drafts = await agentDraftsClient.fetch<AgentDraftRow[]>(
      getAgentDraftsQuery,
      { types: [...AGENT_WRITE_TYPES] },
    );
    return NextResponse.json(
      { success: true, drafts },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("admin agent drafts GET failed:", error);
    return adminErrorResponse(500, "Unable to load drafts");
  }
}
