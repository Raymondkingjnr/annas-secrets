"use client";

import React from "react";
import { getToolName, isTextUIPart, isToolUIPart, type UIMessage } from "ai";
import {
  AlertTriangle,
  ArrowUp,
  Bot,
  Info,
  LayoutGrid,
  PackageMinus,
  PenSquare,
  RefreshCw,
  Square,
  Star,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AgentMessage,
  AgentThinking,
} from "@/components/admin/agent/agent-message";
// import PublishDraftsButton from "@/components/admin/agent/publish-drafts-dialog";
import { useAdminAgentChat } from "@/components/admin/agent/use-admin-agent-chat";
import { useAgentDrafts } from "@/components/admin/agent/use-agent-drafts";

const MAX_INPUT = 4000;

const SUGGESTIONS = [
  {
    icon: TrendingUp,
    title: "Best sellers",
    prompt: "What are my top-selling products in the last 30 days?",
  },
  {
    icon: TrendingDown,
    title: "Slow sellers",
    prompt:
      "Which products sold the least or nothing at all in the last 30 days?",
  },
  {
    icon: LayoutGrid,
    title: "Top categories",
    prompt: "Which categories sell the most in the last 30 days?",
  },
  {
    icon: Star,
    title: "Customer reviews",
    prompt:
      "Summarise customer reviews: best and worst rated products, and what customers are saying recently.",
  },
  {
    icon: PenSquare,
    title: "Update an item",
    prompt: "Update the original price or discount price of ",
  },
  {
    icon: PackageMinus,
    title: "Low stock",
    prompt: "Which products have 5 or fewer items left in stock?",
  },
] as const;

export default function AdminAgentChat() {
  const drafts = useAgentDrafts();
  const refreshDrafts = drafts.refresh;

  const chat = useAdminAgentChat({
    onTurnFinished: React.useCallback(() => {
      void refreshDrafts();
    }, [refreshDrafts]),
  });

  const [input, setInput] = React.useState("");
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const { messages, status, error, isBusy } = chat;
  const lastMessage = messages.at(-1);
  const waitingForFirstToken =
    status === "submitted" ||
    (status === "streaming" && lastMessage?.role === "user");
  const awaitingApproval = messages.some((message) =>
    message.parts.some(
      (part) => "state" in part && part.state === "approval-requested",
    ),
  );

  // Keep the newest message in view while the reply streams in.
  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  // Grow the textarea with its content (up to a cap).
  React.useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const submit = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;
    void chat.sendText(trimmed);
    setInput("");
  };

  const pickSuggestion = (prompt: string) => {
    if (prompt.endsWith(" ")) {
      // Unfinished prompt: let the owner complete it.
      setInput(prompt);
      requestAnimationFrame(() => {
        const el = inputRef.current;
        el?.focus();
        el?.setSelectionRange(prompt.length, prompt.length);
      });
      return;
    }
    submit(prompt);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submit(input);
    }
  };

  return (
    <section
      aria-label="Store assistant"
      className="flex h-[calc(100dvh-13rem)] min-h-[520px] flex-col overflow-hidden rounded-brand-lg border border-line bg-cream-page shadow-brand-sm"
    >
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white">
            <Bot className="h-[18px] w-[18px]" aria-hidden />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-bold text-ink-dark">
              Store assistant
            </h2>
            <p className="flex items-center gap-1.5 text-[11.5px] text-ink-light">
              <StatusDot status={status} awaitingApproval={awaitingApproval} />
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              chat.startNewThread();
              setInput("");
            }}
            disabled={messages.length === 0 && !isBusy}
            aria-label="Start a new chat"
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-line bg-white px-3 text-[12px] font-semibold text-ink-dark transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden />
            <span className="hidden sm:inline">New chat</span>
          </button>

          {/* <PublishDraftsButton
            drafts={drafts.drafts}
            loadState={drafts.loadState}
            loadError={drafts.loadError}
            publishing={drafts.publishing}
            disabled={isBusy}
            onRetry={() => void drafts.refresh()}
            onPublish={drafts.publish}
          /> */}
        </div>
      </header>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-3 py-5 sm:px-6"
        aria-live="polite"
        aria-busy={isBusy}
      >
        {messages.length === 0 ?
          <EmptyState onPick={pickSuggestion} disabled={isBusy} />
        : <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
            {messages.map((message) =>
              hasVisibleContent(message) ?
                <AgentMessage
                  key={message.id}
                  message={message}
                  approvalsDisabled={status === "submitted"}
                  onApproval={(id, approved) =>
                    void chat.respondToApproval(id, approved)
                  }
                />
              : null,
            )}

            {waitingForFirstToken && <AgentThinking />}

            {error && (
              <div
                role="alert"
                className="flex flex-col gap-2 rounded-brand-md border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="flex items-start gap-2">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden
                  />
                  {friendlyError(error)}
                </span>
                <button
                  type="button"
                  onClick={() => void chat.regenerate()}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 self-start rounded-[8px] border border-red-200 bg-white px-3 font-semibold transition-colors hover:border-red-400 sm:self-auto"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                  Retry
                </button>
              </div>
            )}
          </div>
        }
      </div>

      {/* Composer */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(input);
        }}
        className="border-t border-line bg-white px-3 pb-3 pt-2.5 sm:px-6"
      >
        <div className="mx-auto w-full max-w-3xl">
          <div
            className={cn(
              "flex items-end gap-2 rounded-brand-lg border bg-white px-3 py-1 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15",
              input.length > MAX_INPUT ? "border-red-300" : "border-line",
            )}
          >
            <label htmlFor="admin-agent-input" className="sr-only">
              Message the store assistant
            </label>
            <textarea
              id="admin-agent-input"
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder={
                awaitingApproval ?
                  "Approve or decline the change above first…"
                : "Ask about sales, reviews, products or stock, or tell me what to update…"
              }
              disabled={awaitingApproval}
              className="max-h-[150px] min-h-[15px] flex-1 resize-none bg-transparent py-1.5 text-[13px] text-ink-dark placeholder:text-ink-light focus:outline-none disabled:cursor-not-allowed"
            />

            {isBusy ?
              <button
                type="button"
                onClick={() => void chat.stop()}
                aria-label="Stop the reply"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink-dark transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden />
              </button>
            : <button
                type="submit"
                aria-label="Send message"
                disabled={
                  !input.trim() || input.length > MAX_INPUT || awaitingApproval
                }
                className="flex h-[1.7rem] w-[1.7rem] shrink-0 items-center justify-center rounded-full bg-brand text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" aria-hidden />
              </button>
            }
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-3 px-1 text-[10px] text-ink-light">
            <span className="flex items-center gap-1">
              <Info className="h-3 w-3 shrink-0" aria-hidden />
              Changes are saved as drafts. Nothing goes live until you press
              Publish.
            </span>
            {input.length > MAX_INPUT * 0.8 && (
              <span
                className={cn(
                  "shrink-0 tabular-nums",
                  input.length > MAX_INPUT && "font-semibold text-red-700",
                )}
              >
                {input.length}/{MAX_INPUT}
              </span>
            )}
          </div>
        </div>
      </form>
    </section>
  );
}

function EmptyState({
  onPick,
  disabled,
}: {
  onPick: (prompt: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col items-center justify-center py-6 text-center">
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-subtle text-brand">
        <Bot className="h-5 w-5" aria-hidden />
      </div>
      <h3 className="mt-3 text-sm font-bold text-ink-dark">
        How can I help with the store today?
      </h3>
      <p className="mt-1 max-w-md text-[11px] text-ink-light">
        Update existing products, see best and slow sellers, top categories and
        customer reviews. You review every change before it goes live.
      </p>

      <div className="mt-6 grid w-full gap-2.5 sm:grid-cols-2">
        {SUGGESTIONS.map((suggestion) => {
          const Icon = suggestion.icon;
          return (
            <button
              key={suggestion.title}
              type="button"
              disabled={disabled}
              onClick={() => onPick(suggestion.prompt)}
              className="group flex items-start gap-3 rounded-brand-md border border-line bg-white px-3.5 py-3 text-left transition-colors hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-50"
            >
              <Icon
                className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                aria-hidden
              />
              <span className="min-w-0">
                <span className="block text-[12px] font-semibold text-ink-dark group-hover:text-brand">
                  {suggestion.title}
                </span>
                <span className="mt-0.5 line-clamp-2 block text-[11px] font-thin text-ink-light">
                  {suggestion.prompt.endsWith(" ") ?
                    `${suggestion.prompt.trim()}…`
                  : suggestion.prompt}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StatusDot({
  status,
  awaitingApproval,
}: {
  status: string;
  awaitingApproval: boolean;
}) {
  const { label, color } =
    awaitingApproval ?
      { label: "Waiting for your approval", color: "bg-amber-500" }
    : status === "submitted" || status === "streaming" ?
      { label: "Working…", color: "bg-brand animate-pulse" }
    : status === "error" ?
      { label: "Something went wrong", color: "bg-red-500" }
    : { label: "Ready", color: "bg-emerald-500" };

  return (
    <>
      <span className={cn("h-1.5 w-1.5 rounded-full", color)} aria-hidden />
      {label}
    </>
  );
}

/** Skip assistant messages that only contain hidden parts (e.g. status data). */
function hasVisibleContent(message: UIMessage) {
  if (message.role === "user") return true;
  return message.parts.some(
    (part) =>
      (isTextUIPart(part) && part.text.trim().length > 0) ||
      (part.type === "reasoning" && part.text.trim().length > 0) ||
      (isToolUIPart(part) && getToolName(part) !== "final_answer"),
  );
}

function friendlyError(error: Error) {
  const message = error.message || "";
  // Route errors arrive as the JSON body: { success: false, error: "..." }.
  let serverMessage: string | null = null;
  try {
    const parsed: unknown = JSON.parse(message);
    if (
      parsed &&
      typeof parsed === "object" &&
      "error" in parsed &&
      typeof parsed.error === "string"
    ) {
      serverMessage = parsed.error;
    }
  } catch {
    // Not JSON: a stream error message or a network error.
  }
  if (serverMessage) return serverMessage;

  if (/404|not found/i.test(message)) {
    return "The assistant isn't connected yet. The chat screen is ready; the agent's server route still needs to be added.";
  }
  if (/401|403|unauthori[sz]ed|forbidden/i.test(message)) {
    return "You don't have access to the assistant. Sign in with the owner account and try again.";
  }
  if (/fetch|network/i.test(message)) {
    return "Couldn't reach the assistant. Check your connection and try again.";
  }
  if (message && message.length < 300 && !/^\s*</.test(message)) {
    return message;
  }
  return "The assistant ran into a problem with that request. Try again.";
}
