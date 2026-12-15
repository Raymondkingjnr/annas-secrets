# Build an owner-only Sanity agent chat

You can build this, but three things block it in the current repo. First, `content-agent` needs a **Sanity Studio on v5.1.0 or later** ([Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)), and the project uses `sanity` ^4. Second, it needs a **project-level API token with the Editor role or above** ([Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)). Third, `useChat` comes from **`@ai-sdk/react`**, which is not installed. That package is also a peer dependency of `content-agent` ([npm](https://www.npmjs.com/package/content-agent)). Once those are fixed, the design is short. `content-agent@1.5.0` is Sanity's official Vercel AI SDK provider. Its `ContentAgent` class **extends AI SDK `ToolLoopAgent`** (tarball README), so one Next.js route handler gated by Clerk can create the agent and return `createAgentUIStreamResponse`. Your own chat UI then talks to that route through `useChat` and `DefaultChatTransport`. The Sanity token stays on the server, which is what Sanity asks for: "proxy requests through your own backend" ([Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)). The agent can query the dataset (reads, bulk analysis, web search) and can create or update documents. **It can only write drafts or versions. It never publishes and never deletes** ([Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)). So the Publish button is a separate server action that sends `sanity.action.document.publish` through the Actions API ([Sanity: Actions](https://www.sanity.io/docs/content-lake/dispatch-actions)). One point is easy to miss: **AI SDK tool approvals do not apply to provider-executed tools** ([AI SDK: Tool Approvals](https://ai-sdk.dev/docs/agents/tool-approvals)). Sanity's own write tools run on Sanity's servers, so your human checkpoint is the draft-only rule plus the Publish button. An Approve button in the chat does not provide it.

## Three blockers come before any code

**Studio v4 is a hard stop.** The Content Agent API looks up a "compatible application", meaning a Studio connected to your organization. If none qualifies, every call fails with `NO_COMPATIBLE_APPLICATIONS`: "No studio running Sanity Studio v5.1.0 or later is connected to your organization" ([Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)). The product page calls for v5.1.0 or later and **recommends v6**. Self-hosted studios must run `npx sanity@latest deploy --external` and repeat it on every deployment ([Sanity: Content Agent intro](https://www.sanity.io/docs/content-agent/introduction)). The Studio embedded at `src/app/(cms)/` therefore has to move to `sanity` v5.1+ (preferably v6). It then has to be registered with `deploy --external` and opened at least once before the API returns anything ([Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)). Nothing else in the stack forces an upgrade. `@sanity/client` 7 is fine, as long as it is **7.8.0 or later** for the Actions API used by Publish ([Sanity: Actions](https://www.sanity.io/docs/content-lake/dispatch-actions)).

**The token must be project-scoped Editor or higher.** An organization token or robot token fails with `SIO-401-ANF`, and a token from another project fails with `projectUserNotFoundError` ([Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)). You also need the **organization ID**, which is shown in project settings. The provider has no `projectId` or `dataset` options. You select the dataset with an application key in the form `"projectId.datasetName"` (tarball `types.d.ts`). This requirement works against least privilege. Sanity's security guidance recommends Contributor-style roles that can "edit but not publish" ([Sanity: custom roles](https://www.sanity.io/docs/content-lake/build-a-custom-role-with-the-access-api)), but the Content Agent token has to be Editor. The practical answer is to keep the token server-only, and to rely on the agent's own `filter.write` and `perspectives.write: 'drafts'` limits. Do not count on token scope to contain it. Every call also **consumes AI credits, and writes cost more than reads** ([Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)). The API itself is still a `vX` preview whose "endpoints and behavior may change" ([Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)).

**The AI SDK side is missing one package and needs Node 22.** `useChat` lives in `@ai-sdk/react`, now v4.x. Version 4.0.201 pins `ai` to exactly 7.1.5, and its peer range `^18 || ~19.0.1 || …` covers **React 18.3, so React does not need upgrading** ([npm @ai-sdk/react](https://www.npmjs.com/package/@ai-sdk/react)). AI SDK 7 is ESM-only and requires **Node.js 22 or later** ([AI SDK: Migrate 6.x to 7.0](https://ai-sdk.dev/docs/migration-guides/migration-guide-7-0)). Content Agent also lists Node 22+ ([Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)). Keep `ai` and `@ai-sdk/react` at matching versions to avoid two copies and mismatched types. On zod: `content-agent` depends on zod `^3.25.76` and `ai` accepts `^3.25.76 || ^4.1.8` ([npm ai](https://www.npmjs.com/package/ai)), so either major works for your own tool schemas.

```bash
npm i @ai-sdk/react@^4 ai@7.1.5 content-agent@^1.5.0 @sanity/id-utils
npm i sanity@^5.1 # or ^6 (recommended) – then: npx sanity@latest deploy --external
```

| Requirement      | Current repo      | Needed                                                               | Source                                                                              |
| ---------------- | ----------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Sanity Studio    | `sanity` ^4       | **v5.1.0+ (v6 recommended)**, deployed or registered and opened once | [Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)                      |
| Agent token      | (unknown)         | **Project-level, Editor+**; not org or robot                         | [Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)                      |
| `useChat`        | **not installed** | `@ai-sdk/react` ^4 (React 18 OK)                                     | [npm](https://www.npmjs.com/package/@ai-sdk/react)                                  |
| Runtime          | (check)           | Node 22+                                                             | [AI SDK v7 migration](https://ai-sdk.dev/docs/migration-guides/migration-guide-7-0) |
| `@sanity/client` | ^7                | ≥ 7.8.0, apiVersion ≥ `2025-02-19` for actions                       | [Sanity: Actions](https://www.sanity.io/docs/content-lake/dispatch-actions)         |

`content-agent`'s peer range is `ai >=6.0.0`, and its model implements `LanguageModelV3`. The `ai@7.1.5` type definitions still accept V3 models, but **no official statement says 1.5.0 has been tested against v7**. Compatibility is inferred from the types, so smoke-test it first ([npm](https://www.npmjs.com/package/content-agent)).

## One server route proxies the agent while Sanity runs the tools

The package has five entry points. `content-agent` exports `createContentAgent`. `content-agent/agent` exports the `ContentAgent` class. The other three are `/transport`, `/react` and `/messages` ([npm](https://www.npmjs.com/package/content-agent)). Sanity's README makes `ContentAgent` the recommended path in 1.x: "pass a `provider` and `threadId` instead of a `model`". It also explains why: the class comes with "safe defaults that prevent empty responses when the model burns its step budget on client tool calls" (tarball README). Every reply arrives through a server-side `final_answer` tool. The client receives its `message` as ordinary `text-delta` chunks. The loop stops on the first `final_answer` or after 20 steps (tarball README). Sanity's own query and mutation tools run on Sanity's side. They show up in your UI as **`dynamic-tool` parts marked `providerExecuted`**. Any AI SDK tools you add send only their schemas to Sanity and run in your own process (tarball `dist/index.js`, `_chunks-es/utils.js`).

Behavior is controlled by `config`. `instruction` adds to Sanity's system prompt. `capabilities.read` and `capabilities.write` take `false`, `{preset:'minimal'}` or `true`/`'standard'`. `filter.read` and `filter.write` are GROQ boolean expressions. `perspectives.write` sets where new documents go; `'drafts'` creates `drafts.*` IDs and limits mutations to matching IDs ([Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)). For "get useful information", the `standard` read preset adds **"sets (bulk analysis)"** on top of queries and web search. For "add and update items", `minimal` write allows simple mutations and `standard` adds bulk mutations ([Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)).

Sanity publishes **no official Next.js App Router example**. The official browser examples either run inside Studio (`createStudioAgent` + `DirectChatTransport`) or connect the browser straight to Sanity (`useContentAgentChat` / `createSanityChatTransport`) (tarball README, `chat-transport.d.ts`). The route below is therefore an inferred sketch. It combines the documented `ContentAgent` API with the documented AI SDK v7 helper, `createAgentUIStreamResponse({ agent, uiMessages, abortSignal })` ([AI SDK: createAgentUIStreamResponse](https://ai-sdk.dev/docs/reference/ai-sdk-core/create-agent-ui-stream-response)).

```ts
// src/lib/agent/content-agent.ts — SKETCH (inferred; API names verified against content-agent@1.5.0 types)
import "server-only";
import { createContentAgent } from "content-agent";
import { ContentAgent } from "content-agent/agent";

export const provider = createContentAgent({
  organizationId: process.env.SANITY_ORG_ID!, // server-only, no NEXT_PUBLIC_
  token: process.env.SANITY_AGENT_TOKEN!, // project-level Editor+ token
});

const APP_KEY = `${process.env.NEXT_PUBLIC_SANITY_PROJECT_ID}.${process.env.NEXT_PUBLIC_SANITY_DATASET}`;

export function createStoreAgent(threadId: string) {
  return new ContentAgent({
    provider,
    threadId,
    application: { key: APP_KEY },
    clientId: "store-admin",
    config: {
      instruction:
        "You help the store owner manage products. Create and update products, categories and brands as drafts only. " +
        "Never claim something is published; the owner publishes with the Publish button.",
      capabilities: { read: true, write: { preset: "minimal" } },
      filter: {
        read: '_type in ["product","category","brand"]',
        write: '_type in ["product","category","brand"]',
      },
      perspectives: { read: ["drafts", "published"], write: "drafts" },
    },
  });
}
```

```ts
// src/app/api/admin/agent/route.ts — SKETCH (inferred; no official Next.js route exists)
import { createAgentUIStreamResponse, type UIMessage } from "ai";
import { requireOwner } from "@/lib/auth/require-owner";
import { createStoreAgent } from "@/lib/agent/content-agent";

export const maxDuration = 60;

export async function POST(req: Request) {
  const ownerId = await requireOwner();
  if (!ownerId) return Response.json({ error: "Forbidden" }, { status: 403 });

  // Client sends only the newest message (see prepareSendMessagesRequest below)
  const { id, message }: { id: string; message: UIMessage } = await req.json();
  const threadId = `owner-${ownerId}-${id}`; // namespace threads to the owner

  return createAgentUIStreamResponse({
    agent: createStoreAgent(threadId),
    uiMessages: [message],
    abortSignal: req.signal,
  });
}
```

The route sends only the latest message for a specific reason, and it is an inference. `ContentAgentModel` forwards **every** prompt message on each call. The Sanity backend, however, **persists thread history itself**, and the package's own transport helper `buildSendBody` "sends only the last turn (the backend persists history and appends it)" (tarball `dist/messages.d.ts`). If you forward the full `useChat` history, the agent may see the history twice. The AI SDK documents a pattern for sending only the last message: `prepareSendMessagesRequest` returning `{ body: { id, message: messages[messages.length - 1] } }` ([AI SDK: Chatbot](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot#transport-configuration)). Test the history behavior against your dataset before relying on it. If you need prior turns after a page reload, `historyToUiMessages` converts `GET /threads/:id` output into UIMessages (tarball). This conflicts with the docs' statement that you "cannot retrieve or modify past messages through the API" ([Sanity docs](https://www.sanity.io/docs/ai/content-agent-api)). The SDK appears newer than the docs.

There is an alternative that keeps Sanity's built-in stream resume. Use `useContentAgentChat` with a `baseURL` that points at your own Next.js proxy, which adds the token and passes SSE through, including `GET …/threads/{id}/stream?afterSeq=N` (tarball `react.d.ts`, `dist/index.js`). That is more proxy code. The `createAgentUIStreamResponse` route is simpler and stays entirely in standard AI SDK territory.

## Your own chat UI renders text, Sanity tool parts and status

You need `useChat` from `@ai-sdk/react` and `DefaultChatTransport` from `ai`, and nothing else. The hook no longer manages the input box, so keep the input in your own `useState` ([AI SDK: useChat](https://ai-sdk.dev/docs/reference/ai-sdk-ui/use-chat)). `status` moves through `submitted`, `streaming`, `ready` and `error`. The hook also returns `stop`, `regenerate`, `error` and `addToolApprovalResponse` ([AI SDK: Chatbot](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot)). The agent's answer arrives as markdown `text` parts by default (`format: 'markdown'`). Sanity's queries and mutations arrive as `dynamic-tool` parts with an untyped `part.toolName`, `input` and `output` ([AI SDK: Dynamic Tools](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-tool-usage#dynamic-tools)). **The names of Sanity's server tools are not documented**, so render them generically, for example as a "Working: {toolName}" chip with a collapsible output. A finished mutation is a good moment to refresh the pending-drafts panel. A tool part can be in any of seven states. The AI SDK says to handle all seven, even for tools that never need approval ([AI SDK: Chatbot Tool Usage](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-tool-usage)).

```tsx
// src/app/(admin)/admin/agent/agent-chat.tsx — SKETCH (assembled from AI SDK v7 doc patterns)
"use client";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, isToolUIPart, getToolName } from "ai";
import { useState } from "react";

export function AgentChat({
  onDraftsChanged,
}: {
  onDraftsChanged: () => void;
}) {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, stop, error, regenerate } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/admin/agent",
      prepareSendMessagesRequest: ({ id, messages }) => ({
        body: { id, message: messages[messages.length - 1] },
      }),
    }),
    onFinish: () => onDraftsChanged(), // refetch pending drafts after each turn
  });

  return (
    <div>
      {messages.map((m) => (
        <div key={m.id} data-role={m.role}>
          {m.parts.map((part, i) => {
            if (part.type === "text")
              return <Markdown key={i}>{part.text}</Markdown>;
            if (isToolUIPart(part)) {
              const done = part.state === "output-available";
              return (
                <ToolChip
                  key={i}
                  name={getToolName(part)}
                  done={done}
                  error={
                    part.state === "output-error" ? part.errorText : undefined
                  }
                />
              );
            }
            return null;
          })}
        </div>
      ))}
      {(status === "submitted" || status === "streaming") && (
        <button onClick={stop}>Stop</button>
      )}
      {error && <button onClick={() => regenerate()}>Retry</button>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) {
            sendMessage({ text: input });
            setInput("");
          }
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={status !== "ready"}
        />
      </form>
    </div>
  );
}
```

The agent's "thinking" status is not shown unless you add it. Status and reasoning come back as `data-agent-status` parts, and the provider routes these only to its `onStreamData(type, data)` callback (tarball `utils.js`). Through `createAgentUIStreamResponse` they never reach `useChat`. To show a status line you would wrap the stream in `createUIMessageStream` and re-emit those parts with `writer.write`. That path is **unverified**, and the payload shape is undocumented. Errors come through as `SanityAgentError` and carry an `isRetryable` flag. The codes include `usage_limit_exceeded`, `no_applications` and `upstream_overloaded` (tarball `index.d.ts`). Mapping them to friendly owner-facing messages is worth the effort, because "out of AI credits" and "Studio not connected" are the failures most likely to show up in practice.

Most online examples are written against an older API that AI SDK v7 has renamed or deprecated. In v7, `stepCountIs` became `isStepCount` and `system` became `instructions`. `onFinish` on the server became `onEnd`. `needsApproval` became `toolApproval`. `result.toUIMessageStreamResponse()` is deprecated in favor of `createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) })` ([AI SDK: Migrate 6.x to 7.0](https://ai-sdk.dev/docs/migration-guides/migration-guide-7-0)). `addToolResult` is deprecated in favor of `addToolOutput` ([AI SDK: useChat](https://ai-sdk.dev/docs/reference/ai-sdk-ui/use-chat)). Run `npx @ai-sdk/codemod v7` on any copied snippet.

## Approval protects only your own tools, so Publish is the real checkpoint

Approval works differently here from a typical AI SDK app. AI SDK v7 approvals (`toolApproval: { myTool: 'user-approval' }`, rendered from `approval-requested` parts and answered with `addToolApprovalResponse`) apply **only to tools your process executes**. The docs say outright that **"provider-executed tools do not use AI SDK approvals"** ([AI SDK: Tool Approvals](https://ai-sdk.dev/docs/agents/tool-approvals)). Content Agent's create and update tools are provider-executed, so the owner cannot approve or deny each draft write from the chat. In the Dashboard product, Content Agent "never makes changes without your approval" ([Sanity: Content Agent intro](https://www.sanity.io/docs/content-agent/introduction)). **No source says whether writes made through the headless API wait for confirmation or are applied to drafts immediately**, so test this. The safe assumption is that drafts appear right away. Containment then comes from three things. `perspectives.write: 'drafts'` keeps the live store untouched. `filter.write` limits which document types can change. And the agent "cannot delete documents" ([Sanity: Content Agent intro](https://www.sanity.io/docs/content-agent/introduction)).

Approval still matters if you give the agent a tool of your own that has side effects. Suppose you later add a `publish_document` or `set_price` client tool. Sanity's README shows the pattern: client tools are defined with `tool({ inputSchema, execute })` and passed as `tools` to `ContentAgent` (tarball README). Since `ContentAgentSettings` is `ToolLoopAgentSettings` without `model`, `toolApproval` should pass straight through. That is **inferred from the types**, not from an example. In that case, set `experimental_toolApprovalSecret`. The AI SDK warns that chat history is client-controlled, so "a client that crafts a valid-looking approval … can bypass the human-in-the-loop step". The secret HMAC-signs each approval to the tool call ID and input and fails closed ([AI SDK: Tool Approvals](https://ai-sdk.dev/docs/agents/tool-approvals)). Pair it with `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses` so the chat resumes after the owner clicks ([AI SDK: Chatbot Tool Usage](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-tool-usage#auto-submit-after-approval)). Keeping publish out of the agent entirely is cleaner. It matches Sanity's own rule that "publishing is always a separate step that you take yourself" ([Sanity: Content Agent intro](https://www.sanity.io/docs/content-agent/introduction)).

## The Publish button lists drafts, validates them and runs one atomic action

The Actions API is Sanity's "preferred way to programmatically interact with Sanity documents" ([Sanity: Actions](https://www.sanity.io/docs/content-lake/dispatch-actions)). `sanity.action.document.publish` copies `drafts.<id>` into `<id>`, creating the published document if needed, and then deletes the draft ([Sanity: Actions](https://www.sanity.io/docs/content-lake/dispatch-actions)). Several actions sent together form **one all-or-nothing transaction**, which returns a `transactionId` you can log ([Sanity: Transactions](https://www.sanity.io/docs/content-lake/actions)). Two caveats apply. First, version documents (release versions) cannot be published this way and need `sanity.action.release.publish` ([Sanity: Actions](https://www.sanity.io/docs/content-lake/dispatch-actions)). Writing to `drafts` keeps you on the simple path. Second, **Content Lake does not enforce your schema for non-Studio clients** ([Sanity: Transactions](https://www.sanity.io/docs/content-lake/actions)). Validate agent drafts, for example with Zod, before publishing to the storefront.

Because Sanity's tool names and outputs are undocumented, do not parse chat tool parts to find which drafts the agent touched. Query for them. The `raw` perspective returns drafts and published documents side by side. Since API `2025-02-19`, the default perspective is `published`, so you must set `raw` explicitly with `useCdn: false` ([Sanity: Perspectives](https://www.sanity.io/docs/content-lake/perspectives)).

```ts
// src/app/(admin)/admin/agent/actions.ts — SKETCH (Actions API call is verbatim-pattern; the rest is inferred)
"use server";
import "server-only";
import { createClient } from "@sanity/client";
import { createDraftId } from "@sanity/id-utils";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/require-owner";

const writeClient = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
  apiVersion: "2026-03-01", // must be >= 2025-02-19 for actions
  token: process.env.SANITY_PUBLISH_TOKEN!, // server-only, write access
  useCdn: false,
});

export async function listPendingDrafts() {
  if (!(await requireOwner())) throw new Error("Forbidden");
  return writeClient.withConfig({ perspective: "raw" }).fetch(
    `*[_id in path("drafts.**") && _type in ["product","category","brand"]]
      | order(_updatedAt desc){ _id, _type, _updatedAt, title,
        "publishedId": string::split(_id, "drafts.")[1] }`,
  );
}

export async function publishDrafts(publishedIds: string[]) {
  const ownerId = await requireOwner();
  if (!ownerId) throw new Error("Forbidden");
  // TODO: re-fetch each draft and validate with your Zod product schema here
  const res = await writeClient.action(
    publishedIds.map((id) => ({
      actionType: "sanity.action.document.publish" as const,
      publishedId: id,
      draftId: createDraftId(id),
    })),
  );
  console.info("publish", {
    ownerId,
    transactionId: res.transactionId,
    publishedIds,
  });
  revalidatePath("/", "layout"); // or revalidateTag for your product queries
  return { transactionId: res.transactionId };
}
```

The single `action([...])` call with an array, the GROQ `string::split` lookup and the exact return type are inferences. The docs confirm only `transactionId` ([Sanity: Actions](https://www.sanity.io/docs/content-lake/dispatch-actions)), so check them against `@sanity/client`'s types. The second token is optional but sensible. You can use one Editor token for both the agent and publishing. Keeping a separate `SANITY_PUBLISH_TOKEN` that only the button's server action imports means a leaked agent route cannot be turned into a publish route. Drafts are also not private: Sanity notes that proposed changes are "readable through the API by anyone with access to the project" ([Sanity: Content Agent intro](https://www.sanity.io/docs/content-agent/introduction)).

## Clerk gating belongs in every handler, not in proxy.ts

On Next.js 16, `clerkMiddleware()` lives in `src/proxy.ts`, with the same code as the old `middleware.ts`, and **protects no routes by default** ([Clerk quickstart](https://clerk.com/docs/nextjs/getting-started/quickstart)). Clerk now says middleware "is not the best place to protect routes" and has **deprecated `createRouteMatcher`**. It recommends checks at the resource ([Clerk clerkMiddleware](https://clerk.com/docs/reference/nextjs/clerk-middleware)). It also warns against relying on checks in layouts, because "these don't re-render on navigation" ([Clerk authorization checks](https://clerk.com/docs/nextjs/guides/secure/authorization-checks)). For a single-owner store, `auth.protect({ role })` and `has({ role })` are the wrong tools, because they check **Organization** roles and need an active Organization ([Clerk authorization checks](https://clerk.com/docs/nextjs/guides/secure/authorization-checks)). Use Clerk's basic RBAC pattern instead. Add `"metadata": "{{user.public_metadata}}"` to the session token in the Dashboard. Declare `CustomJwtSessionClaims` in `types/globals.d.ts`. Then check `sessionClaims.metadata.role` on the server ([Clerk basic RBAC](https://clerk.com/docs/guides/secure/basic-rbac)).

```ts
// src/lib/auth/require-owner.ts — SKETCH (Clerk basic-RBAC pattern + optional user-ID pin)
import "server-only";
import { auth } from "@clerk/nextjs/server";

export async function requireOwner(): Promise<string | null> {
  const { userId, sessionClaims } = await auth();
  if (!userId) return null;
  if (sessionClaims?.metadata?.role !== "admin") return null;
  if (
    process.env.OWNER_CLERK_USER_ID &&
    userId !== process.env.OWNER_CLERK_USER_ID
  )
    return null;
  return userId;
}
```

Call `requireOwner()` at the top of the agent route, the drafts and publish server actions, and the admin page. On the page, `notFound()` or a redirect hides the screen from non-owners. If Cache Components are enabled, `auth()` must run inside a `<Suspense>` boundary such as `loading.tsx` ([Clerk auth()](https://clerk.com/docs/reference/nextjs/app-router/auth)). The current Clerk docs show `isAuthenticated` and newer components that **may come from a major after v6**. On `@clerk/nextjs` ^6, the `userId` null check above is the safe equivalent.

## Conclusion

The two packages divide the work cleanly. `content-agent` is the brain and the hands: Sanity hosts the model, the schema-aware queries and the draft mutations, and bills them as AI credits. The AI SDK is only the wiring and the UI protocol. So model choice, temperature and token limits are not yours to tune. The provider ignores those settings and returns empty usage (tarball `dist/index.js`). Your levers are `config.instruction`, the read/write capability presets, GROQ filters, perspectives, and any client tools you add. The architecture also inverts the usual AI SDK safety story. Per-tool approval cannot reach Sanity's server-side writes, so safety comes from the draft-only rule, the type filter, the separate Publish action and the Clerk check. An Approve button in the chat does not provide it.

Order the work by risk. Upgrade and redeploy the Studio to v5.1+ or v6 first, because nothing else can be tested until `provider.applications()` returns your Studio. Then run a read-only smoke test to confirm `content-agent@1.5.0` works with `ai@7.1.5` and to see what the undocumented tool parts look like. Only then enable `write: { preset: 'minimal' }`, and check whether headless writes land as drafts immediately. Three things remain open: whether full-history requests duplicate context, the shape of `data-agent-status`, and Sanity's tool names. Each is an hour of logging against your own dataset, not a reason to delay the build.
