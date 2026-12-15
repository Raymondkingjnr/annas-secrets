"use client";

import React from "react";

/** A draft the agent created or changed that is not live on the store yet. */
export type AgentDraft = {
  /** Published document id (without the `drafts.` prefix). */
  id: string;
  type: "product" | "category" | "brands" | (string & {});
  title: string;
  updatedAt: string;
  /** True when there is no published version yet (a brand-new item). */
  isNew: boolean;
};

type DraftsResponse = { success: true; drafts: AgentDraft[] };
/** A draft that was not published, with the reason (e.g. "Needs an image"). */
export type SkippedDraft = { id: string; title: string; reason: string };
export type PublishResult = { published: string[]; skipped: SkippedDraft[] };

type PublishResponse = { success: true } & PublishResult;
type ErrorResponse = { success: false; error: string };

export const AGENT_DRAFTS_API = "/api/admin/agent/drafts";
export const AGENT_PUBLISH_API = "/api/admin/agent/publish";

type LoadState = "loading" | "ready" | "error" | "unavailable";

type LoadResult =
  | { state: "ready"; drafts: AgentDraft[] }
  | { state: "unavailable" }
  | { state: "error"; error: string };

/** Fetches pending drafts. Never throws; failures come back as a result. */
async function fetchDrafts(): Promise<LoadResult> {
  try {
    const res = await fetch(AGENT_DRAFTS_API, { cache: "no-store" });
    if (res.status === 404) return { state: "unavailable" };
    const json = (await res.json()) as DraftsResponse | ErrorResponse;
    if (!res.ok || !json.success) {
      return {
        state: "error",
        error: json.success ? `Request failed (${res.status})` : json.error,
      };
    }
    return { state: "ready", drafts: json.drafts };
  } catch (error) {
    return {
      state: "error",
      error: error instanceof Error ? error.message : "Could not load drafts.",
    };
  }
}

/**
 * Pending drafts + publishing for the admin agent.
 * `unavailable` means the drafts/publish routes are not deployed yet (404).
 */
export function useAgentDrafts() {
  const [drafts, setDrafts] = React.useState<AgentDraft[]>([]);
  const [loadState, setLoadState] = React.useState<LoadState>("loading");
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [publishing, setPublishing] = React.useState(false);

  const applyResult = React.useCallback((result: LoadResult) => {
    setLoadState(result.state);
    setDrafts(result.state === "ready" ? result.drafts : []);
    setLoadError(result.state === "error" ? result.error : null);
  }, []);

  const refresh = React.useCallback(async () => {
    applyResult(await fetchDrafts());
  }, [applyResult]);

  // Initial load: state is only set when the request resolves.
  React.useEffect(() => {
    let cancelled = false;
    void fetchDrafts().then((result) => {
      if (!cancelled) applyResult(result);
    });
    return () => {
      cancelled = true;
    };
  }, [applyResult]);
  /** Publishes the given drafts. Returns what went live and what was skipped. */
  const publish = React.useCallback(
    async (ids: string[]): Promise<PublishResult> => {
      if (ids.length === 0) return { published: [], skipped: [] };
      setPublishing(true);
      try {
        const res = await fetch(AGENT_PUBLISH_API, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids }),
        });
        if (res.status === 404) {
          setLoadState("unavailable");
          throw new Error("Publishing is not connected yet.");
        }
        const json = (await res.json()) as PublishResponse | ErrorResponse;
        if (!res.ok || !json.success) {
          throw new Error(
            json.success ? `Publish failed (${res.status})` : json.error,
          );
        }
        setDrafts((current) =>
          current.filter((draft) => !json.published.includes(draft.id)),
        );
        return { published: json.published, skipped: json.skipped ?? [] };
      } finally {
        setPublishing(false);
      }
    },
    [],
  );

  return { drafts, loadState, loadError, publishing, refresh, publish };
}
