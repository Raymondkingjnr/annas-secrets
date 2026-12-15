"use client";

import React from "react";
import toast from "react-hot-toast";
import { FileClock, Rocket, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import type {
  AgentDraft,
  PublishResult,
} from "@/components/admin/agent/use-agent-drafts";

const TYPE_LABEL: Record<string, string> = {
  product: "Product",
  category: "Category",
  brands: "Brand",
};

type Props = {
  drafts: AgentDraft[];
  loadState: "loading" | "ready" | "error" | "unavailable";
  loadError: string | null;
  publishing: boolean;
  disabled?: boolean;
  onRetry: () => void;
  onPublish: (ids: string[]) => Promise<PublishResult>;
};

/** "Publish" button + confirmation dialog listing the agent's pending drafts. */
export default function PublishDraftsButton({
  drafts,
  loadState,
  loadError,
  publishing,
  disabled,
  onRetry,
  onPublish,
}: Props) {
  const [open, setOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  const openDialog = () => {
    // Select everything by default each time the dialog opens.
    setSelected(new Set(drafts.map((draft) => draft.id)));
    setSkipped([]);
    setOpen(true);
  };

  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const [skipped, setSkipped] = React.useState<PublishResult["skipped"]>([]);

  const handlePublish = async () => {
    try {
      const result = await onPublish([...selected]);
      const live = result.published.length;
      if (live > 0) {
        toast.success(
          live === 1 ?
            "1 change is now live on the store."
          : `${live} changes are now live on the store.`,
        );
      }
      if (result.skipped.length > 0) {
        // Keep the dialog open so the owner can see what needs fixing.
        setSkipped(result.skipped);
        setSelected(new Set(result.skipped.map((item) => item.id)));
        if (live === 0) toast.error("Nothing was published. See the reasons.");
        return;
      }
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not publish changes.",
      );
    }
  };

  const count = drafts.length;

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        disabled={disabled || publishing}
        className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-brand px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {publishing ?
          <Spinner className="size-3.5" />
        : <Rocket className="h-3.5 w-3.5" aria-hidden />}
        Publish
        {count > 0 && (
          <span className="rounded-full bg-white/25 px-1.5 py-0.5 text-[10px] font-bold leading-none">
            {count}
          </span>
        )}
      </button>

      <Dialog open={open} onOpenChange={(next) => !publishing && setOpen(next)}>
        <DialogContent className="max-w-lg rounded-brand-lg border-line bg-white">
          <DialogHeader>
            <DialogTitle className="text-ink-dark">
              Publish changes to the store
            </DialogTitle>
            <DialogDescription className="text-[13px] text-ink-light">
              The assistant saves its work as drafts. Choose which drafts go
              live for customers.
            </DialogDescription>
          </DialogHeader>

          {skipped.length > 0 && (
            <div
              role="alert"
              className="rounded-brand-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-[12.5px] text-amber-900"
            >
              <p className="font-semibold">
                {skipped.length === 1 ?
                  "1 draft was not published:"
                : `${skipped.length} drafts were not published:`}
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {skipped.map((item) => (
                  <li key={item.id} className="break-words">
                    <span className="font-semibold">{item.title}</span>:{" "}
                    {item.reason}
                  </li>
                ))}
              </ul>
              <p className="mt-1.5">
                Fix these in Sanity Studio or ask the assistant, then publish
                again.
              </p>
            </div>
          )}

          <div className="max-h-[50vh] overflow-y-auto">
            {loadState === "loading" && (
              <ul className="space-y-2" aria-label="Loading drafts">
                {[0, 1, 2].map((i) => (
                  <li
                    key={i}
                    className="h-14 animate-pulse rounded-brand-md bg-cream-card"
                  />
                ))}
              </ul>
            )}

            {loadState === "unavailable" && (
              <EmptyNote
                title="Publishing isn't connected yet"
                text="The chat screen is ready. Publishing starts working once the agent's server routes are added."
              />
            )}

            {loadState === "error" && (
              <div className="rounded-brand-md border border-red-200 bg-red-50 px-3 py-3 text-[13px] text-red-800">
                <p>{loadError ?? "Could not load drafts."}</p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-2 font-semibold underline underline-offset-2"
                >
                  Try again
                </button>
              </div>
            )}

            {loadState === "ready" && count === 0 && (
              <EmptyNote
                title="Nothing to publish"
                text="Ask the assistant to add or update an item. Its changes appear here as drafts."
              />
            )}

            {loadState === "ready" && count > 0 && (
              <ul className="space-y-2">
                {drafts.map((draft) => {
                  const checked = selected.has(draft.id);
                  return (
                    <li key={draft.id}>
                      <label
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-brand-md border px-3 py-2.5 transition-colors",
                          checked ?
                            "border-brand bg-brand-subtle/40"
                          : "border-line hover:border-brand/50",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(draft.id)}
                          disabled={publishing}
                          className="mt-0.5 h-4 w-4 accent-brand"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block break-words text-[13px] font-semibold text-ink-dark">
                            {draft.title || "Untitled"}
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-ink-light">
                            <span>{TYPE_LABEL[draft.type] ?? draft.type}</span>
                            <span aria-hidden>·</span>
                            <span>{draft.isNew ? "New item" : "Edited"}</span>
                            <span aria-hidden>·</span>
                            <time dateTime={draft.updatedAt}>
                              {formatTime(draft.updatedAt)}
                            </time>
                          </span>
                        </span>
                        {draft.isNew ?
                          <Sparkles
                            className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                            aria-hidden
                          />
                        : <FileClock
                            className="mt-0.5 h-4 w-4 shrink-0 text-ink-light"
                            aria-hidden
                          />
                        }
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={publishing}
              className="inline-flex h-10 items-center justify-center rounded-[8px] border border-line bg-white px-4 text-[13px] font-semibold text-ink-dark transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handlePublish}
              disabled={
                publishing || loadState !== "ready" || selected.size === 0
              }
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[8px] bg-brand px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {publishing && <Spinner className="size-4" />}
              {publishing ?
                "Publishing…"
              : `Publish ${selected.size || ""}`.trim()}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function EmptyNote({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-brand-md border border-dashed border-line bg-cream-card/40 px-4 py-6 text-center">
      <p className="text-[13px] font-semibold text-ink-dark">{title}</p>
      <p className="mt-1 text-[12.5px] text-ink-light">{text}</p>
    </div>
  );
}

function formatTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}
