import "server-only";
import {
  createContentAgent,
  type Application,
  type ContentAgentProvider,
} from "content-agent";
import { ContentAgent } from "content-agent/agent";
import backClient from "./backendClient";

/** Document types the assistant may create or edit (as drafts) and you may publish. */
export const AGENT_WRITE_TYPES = ["product", "category", "brands"] as const;
export type AgentWriteType = (typeof AGENT_WRITE_TYPES)[number];

/**
 * Document types the assistant may read. Orders, bank accounts and store
 * settings are left out on purpose: every signed-in Clerk user can open the
 * admin screen today, so the agent must not expose customer data.
 */
const AGENT_READ_TYPES = [...AGENT_WRITE_TYPES, "review"] as const;

const inTypes = (types: readonly string[]) =>
  `_type in [${types.map((type) => JSON.stringify(type)).join(", ")}]`;

const INSTRUCTION = `
You are the store assistant for Anna's Secrets, a Nigerian skincare shop. You help the owner add and update catalogue items and answer questions about the catalogue.

Content model:
- product: name (required), slug (required, lowercase words joined by hyphens, max 96 chars, unique), price (required regular/original price in Nigerian naira), discountPrice (optional sale price, lower than price), stock (required, whole number), size (short text like "200ml"), description (plain text), categories (required, array of references to category), brand (reference to brands), image (required), topSales / featuredProduct / newArrival (booleans).
- category and brands: name, slug, image (required).

Rules:
- Every change you make is a draft. Never say a change is live or published; tell the owner to review it and press Publish.
- You cannot upload images. When you create an item, say clearly that the owner must add an image in Sanity Studio or product panel before it can be published.
- Reuse existing categories and brands by reference; do not create duplicates. Check slugs are not already used.
- Before changing price or stock, state the old and new values in your reply.
- Ask a short question when a required detail is missing instead of guessing.
- Keep replies short and clear. Use naira amounts like ₦12,500 in prose.
`.trim();

/** Thrown when the assistant's environment variables are missing. */
export class AgentConfigError extends Error {}

let provider: ContentAgentProvider | null = null;

function getProvider(): ContentAgentProvider {
  if (provider) return provider;

  const organizationId = process.env.SANITY_ORG_ID;
  const token = process.env.SANITY_STUDIO_TOKEN;
  if (!organizationId || !token) {
    throw new AgentConfigError(
      "The assistant is not configured: set SANITY_ORG_ID and SANITY_STUDIO_TOKEN.",
    );
  }

  provider = createContentAgent({ organizationId, token });
  return provider;
}

/** "projectId.dataset": the dataset a connected Studio points at. */
function getResourceId() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  const dataset = process.env.NEXT_PUBLIC_SANITY_PROJECT_DATASET;
  if (!projectId || !dataset) {
    throw new AgentConfigError(
      "The assistant is not configured: Sanity project ID or dataset is missing.",
    );
  }
  return `${projectId}.${dataset}`;
}

/** Workspace name in studio-agent/sanity.config.ts (`name: "default"`). */
const STUDIO_WORKSPACE = "default";

let applicationPromise: Promise<Application> | null = null;

/**
 * Finds the connected Studio (v5.1+) for this project and dataset. Sanity gives
 * each Studio its own application key, so it is looked up rather than guessed.
 * Cached after the first success; failures are retried on the next message.
 */
function getApplication(): Promise<Application> {
  applicationPromise ??= (async () => {
    const resourceId = getResourceId();
    const apps = await getProvider().applications();
    const forDataset = apps.filter((app) => app.resource?.id === resourceId);
    const match =
      forDataset.find((app) => app.name === STUDIO_WORKSPACE) ?? forDataset[0];

    if (!match?.key) {
      // The provider caches the list, so start fresh next time (e.g. right
      // after the Studio is deployed and opened for the first time).
      provider = null;
      throw new AgentConfigError(
        `No connected Sanity Studio found for ${resourceId}. Deploy studio-agent (pnpm run deploy:studio), open it once, then try again.`,
      );
    }
    return { key: match.key };
  })().catch((error: unknown) => {
    applicationPromise = null;
    throw error;
  });

  return applicationPromise;
}

/**
 * Creates the Content Agent for one conversation thread.
 * The agent writes drafts only, and only to products, categories and brands.
 */
export async function createStoreAgent(threadId: string) {
  const application = await getApplication();
  return new ContentAgent({
    provider: getProvider(),
    threadId,
    application,
    clientId: "annas-secrets-admin",
    config: {
      instruction: INSTRUCTION,
      capabilities: {
        read: true,
        write: { preset: "minimal" },
      },
      filter: {
        read: inTypes(AGENT_READ_TYPES),
        write: inTypes(AGENT_WRITE_TYPES),
      },
      perspectives: {
        read: ["drafts", "published"],
        write: "drafts",
      },
    },
  });
}

/**
 * Write client for listing and publishing drafts. The Actions API needs
 * apiVersion 2025-02-19 or later; `raw` shows drafts and published docs together.
 */
export const agentDraftsClient = backClient.withConfig({
  apiVersion: "2025-02-19",
  perspective: "raw",
});
