import { NextResponse } from "next/server";
import { z } from "zod";
import {
  adminErrorResponse,
  requireAdminAuth,
  sanityIdSchema,
  slugSchema,
} from "@/lib/admin-api";
import {
  AGENT_WRITE_TYPES,
  agentDraftsClient,
  type AgentWriteType,
} from "@/lib/admin-agent";
import { getAgentDraftsByIdsQuery } from "@/lib/sanityQueries";

const PublishRequestSchema = z.object({
  // Published ids (no "drafts." prefix), as listed by GET /api/admin/agent/drafts.
  ids: z.array(sanityIdSchema).min(1, "Choose at least one draft").max(50),
});

type DraftForPublish = {
  _id: string;
  _rev: string;
  _type: AgentWriteType;
  name: string | null;
  slug: string | null;
  price: number | null;
  discountPrice: number | null;
  stock: number | null;
  imageRef: string | null;
  categoryCount: number | null;
  brandRef: string | null;
  isNew: boolean;
};

type Skipped = { id: string; title: string; reason: string };

// Content Lake does not enforce the Studio schema for API writes, so check the
// required fields here before anything goes live on the store.
const nameSchema = z.string({ error: "a name" }).trim().min(1, "a name");
const imageSchema = z.string({ error: "an image" }).min(1, "an image");
const DRAFT_RULES: Record<AgentWriteType, z.ZodType> = {
  product: z.object({
    name: nameSchema,
    slug: slugSchema,
    price: z.number({ error: "a price" }).nonnegative("a valid price"),
    discountPrice: z.number().nonnegative().optional(),
    stock: z
      .number({ error: "a stock count" })
      .int("a whole-number stock count")
      .nonnegative("a valid stock count"),
    imageRef: imageSchema,
    categoryCount: z.number().int().min(1, "at least one category"),
  }),
  category: z.object({
    name: nameSchema,
    slug: slugSchema,
    imageRef: imageSchema,
  }),
  brands: z.object({
    name: nameSchema,
    slug: slugSchema,
    imageRef: imageSchema,
  }),
};

// Publish categories and brands before products that may reference them.
const PUBLISH_ORDER: Record<AgentWriteType, number> = {
  category: 0,
  brands: 1,
  product: 2,
};

function missingFields(draft: DraftForPublish): string | null {
  // GROQ returns null for missing fields; zod treats undefined as "missing".
  const values = Object.fromEntries(
    Object.entries(draft).map(([key, value]) => [key, value ?? undefined]),
  );
  const result = DRAFT_RULES[draft._type].safeParse({
    ...values,
    categoryCount: draft.categoryCount ?? 0,
    ...(draft._type === "product" ?
      { discountPrice: draft.discountPrice ?? undefined }
    : {}),
  });
  if (
    draft._type === "product" &&
    draft.discountPrice !== null &&
    (draft.discountPrice < 0 || draft.discountPrice >= (draft.price ?? 0))
  ) {
    return "Discount price must be lower than the regular price";
  }
  if (result.success) return null;
  const problems = [
    ...new Set(
      result.error.issues.map((issue) =>
        issue.path[0] === "slug" ? "a valid slug" : issue.message,
      ),
    ),
  ];
  return `Needs ${problems.join(", ")}`;
}

/**
 * POST /api/admin/agent/publish
 * Body: { ids: string[] }. Publishes each draft (draft → live) after checking
 * required fields. Drafts that fail checks or publishing are reported back in
 * `skipped` and stay as drafts.
 */
export async function POST(req: Request) {
  const userId = await requireAdminAuth();
  if (!userId) return adminErrorResponse(401, "Sign in to publish changes");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return adminErrorResponse(400, "Request body must be JSON");
  }

  const parsed = PublishRequestSchema.safeParse(body);
  if (!parsed.success) {
    return adminErrorResponse(
      400,
      "Invalid publish request",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  const ids = [...new Set(parsed.data.ids)];

  let drafts: DraftForPublish[];
  try {
    drafts = await agentDraftsClient.fetch<DraftForPublish[]>(
      getAgentDraftsByIdsQuery,
      {
        draftIds: ids.map((id) => `drafts.${id}`),
        types: [...AGENT_WRITE_TYPES],
      },
    );
  } catch (error) {
    console.error("admin agent publish lookup failed:", error);
    return adminErrorResponse(500, "Unable to load drafts");
  }

  const published: string[] = [];
  const skipped: Skipped[] = [];

  const found = new Set(drafts.map((draft) => draft._id.slice(7)));
  for (const id of ids) {
    if (!found.has(id)) {
      skipped.push({
        id,
        title: id,
        reason: "No draft found (already published?)",
      });
    }
  }

  const ordered = [...drafts].sort(
    (a, b) => PUBLISH_ORDER[a._type] - PUBLISH_ORDER[b._type],
  );

  // One action per draft so a single bad draft doesn't block the others.
  for (const draft of ordered) {
    const publishedId = draft._id.slice("drafts.".length);
    const title = draft.name?.trim() || "Untitled";

    // The assistant only updates products; new ones go through the product panel.
    if (draft._type === "product" && draft.isNew) {
      skipped.push({
        id: publishedId,
        title,
        reason:
          "New products can't be published from here. Add it in the Products panel.",
      });
      continue;
    }

    const problem = missingFields(draft);
    if (problem) {
      skipped.push({ id: publishedId, title, reason: problem });
      continue;
    }

    try {
      await agentDraftsClient.action({
        actionType: "sanity.action.document.publish",
        draftId: draft._id,
        publishedId,
        // Don't publish if the draft changed after we checked it.
        ifDraftRevisionId: draft._rev,
      });
      published.push(publishedId);
    } catch (error) {
      console.error(`admin agent publish failed for ${publishedId}:`, error);
      skipped.push({
        id: publishedId,
        title,
        reason:
          error instanceof Error && /revision/i.test(error.message) ?
            "The draft changed while publishing. Try again."
          : "Sanity refused to publish it (check its references in Studio).",
      });
    }
  }

  return NextResponse.json({ success: true, published, skipped });
}
