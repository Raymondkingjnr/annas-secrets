import "server-only";
import {
  createContentAgent,
  type Application,
  type ContentAgentProvider,
} from "content-agent";
import { ContentAgent } from "content-agent/agent";
import { tool } from "ai";
import { z } from "zod";
import backClient from "@/lib/backendClient";
import { getAgentReviewsQuery, getAgentSalesQuery } from "@/lib/sanityQueries";

/**
 * Document types the assistant may edit (as drafts) and you may publish.
 * New products are refused at publish time: products are added in the product panel.
 */
export const AGENT_WRITE_TYPES = ["product", "category", "brands"] as const;
export type AgentWriteType = (typeof AGENT_WRITE_TYPES)[number];

/**
 * Document types the assistant may read. Orders, bank accounts and store
 * settings are left out on purpose: every signed-in Clerk user can open the
 * admin screen today, so the agent must not expose customer data. Sales
 * figures come from the get_sales_report tool, which returns totals only.
 */
const AGENT_READ_TYPES = [...AGENT_WRITE_TYPES, "review"] as const;

const inTypes = (types: readonly string[]) =>
  `_type in [${types.map((type) => JSON.stringify(type)).join(", ")}]`;

const INSTRUCTION = `
You are the store assistant for Anna's Secrets, a Nigerian skincare shop. You help the owner update existing catalogue items and answer questions about the catalogue, sales and customer reviews.

Content model:
- product: name, slug (lowercase words joined by hyphens, max 96 chars, unique), price (regular/original price in Nigerian naira), discountPrice (optional sale price, lower than price), stock (whole number), size (short text like "200ml"), description (plain text), categories (array of references to category), brand (reference to brands), image, topSales / featuredProduct / newArrival (booleans).
- category and brands: name, slug, image.
- review: product (reference to product), rating (1 to 5), comment, createdAt.

Rules:
- Never create new products. You only update products that already exist. If the owner asks to add a product, tell them to add it in the Products panel, then you can help edit it.
- Every change you make is a draft. Never say a change is live or published; tell the owner to review it and press Publish.
- You cannot upload images.
- Reuse existing categories and brands by reference; do not create duplicates.
- Before changing price or stock, state the old and new values in your reply.
- Ask a short question when a required detail is missing instead of guessing.
- Keep replies short and clear. Use naira amounts like ₦12,500 in prose.

Sales and reviews:
- For best-selling, slow-selling or unsold products and top categories, call get_sales_report. Units come from orders that were not cancelled. Never guess sales figures; the topSales flag is a manual label, not sales data.
- For ratings and what customers say, call get_review_summary or read review documents. Do not reveal reviewers' names or user ids.
- When useful, combine them: for example a slow seller with low stock, or a best seller with poor reviews.
`.trim();

type SalesData = {
  lines: { id: string | null; quantity: number | null }[] | null;
  products: {
    _id: string;
    name: string | null;
    stock: number | null;
    categories: { _id: string; name: string | null }[] | null;
  }[];
};

/** Units sold per product and per category, ranked. Exported for tests. */
export function buildSalesReport(data: SalesData, limit: number) {
  const units = new Map<string, number>();
  for (const line of data.lines ?? []) {
    if (!line.id || !line.quantity || line.quantity <= 0) continue;
    units.set(line.id, (units.get(line.id) ?? 0) + line.quantity);
  }

  const products = data.products.map((product) => ({
    name: product.name ?? "Untitled",
    unitsSold: units.get(product._id) ?? 0,
    stock: product.stock,
  }));
  const bestFirst = [...products].sort((a, b) => b.unitsSold - a.unitsSold);

  const categories = new Map<string, { name: string; unitsSold: number }>();
  for (const product of data.products) {
    const sold = units.get(product._id) ?? 0;
    for (const category of product.categories ?? []) {
      const entry = categories.get(category._id) ?? {
        name: category.name ?? "Untitled",
        unitsSold: 0,
      };
      // A product in two categories counts towards both.
      entry.unitsSold += sold;
      categories.set(category._id, entry);
    }
  }

  return {
    totalUnitsSold: [...units.values()].reduce((sum, n) => sum + n, 0),
    topSelling: bestFirst.filter((p) => p.unitsSold > 0).slice(0, limit),
    lowSelling: [...bestFirst].reverse().slice(0, limit),
    unsoldCount: products.filter((p) => p.unitsSold === 0).length,
    topCategories: [...categories.values()]
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, limit),
  };
}

// Server-side tools: they run in our route with the write token and return
// totals only, so the agent never sees customer names, phones or addresses.
const storeTools = {
  get_sales_report: tool({
    description:
      "Units sold per product and per category from orders that were not cancelled. Returns top-selling products, low-selling products (including unsold ones), and top categories.",
    inputSchema: z.object({
      days: z
        .number()
        .int()
        .min(1)
        .max(3650)
        .default(30)
        .describe("Look back this many days (default 30)"),
      limit: z
        .number()
        .int()
        .min(1)
        .max(20)
        .default(5)
        .describe("Items per list (default 5)"),
    }),
    execute: async ({ days, limit }) => {
      const since = new Date(Date.now() - days * 86_400_000).toISOString();
      const data = await backClient.fetch<SalesData>(getAgentSalesQuery, {
        since,
      });
      return { periodDays: days, ...buildSalesReport(data, limit) };
    },
  }),
  get_review_summary: tool({
    description:
      "Average rating and review count for every reviewed product, plus the 20 most recent reviews (product, rating, comment, date).",
    inputSchema: z.object({}),
    execute: () =>
      backClient.fetch<{
        products: {
          _id: string;
          name: string | null;
          rating: number | null;
          reviewCount: number;
        }[];
        recent: {
          product: string | null;
          rating: number | null;
          comment: string | null;
          createdAt: string;
        }[];
      }>(getAgentReviewsQuery),
  }),
};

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
    tools: storeTools,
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
