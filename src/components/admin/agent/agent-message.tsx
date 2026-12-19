"use client";

import React from "react";
import {
  getToolName,
  isReasoningUIPart,
  isTextUIPart,
  isToolUIPart,
  type DynamicToolUIPart,
  type ToolUIPart,
  type UIMessage,
} from "ai";
import {
  AlertTriangle,
  Ban,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  PenLine,
  Search,
  X,
} from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import AgentMessageText from "@/components/admin/agent/agent-message-text";

/** The Content Agent sends its visible reply through this tool; it is shown as text. */
const HIDDEN_TOOLS = new Set(["final_answer"]);

type AnyToolPart = ToolUIPart | DynamicToolUIPart;

export function AgentMessage({
  message,
  onApproval,
  approvalsDisabled,
}: {
  message: UIMessage;
  onApproval: (approvalId: string, approved: boolean) => void;
  approvalsDisabled?: boolean;
}) {
  const isUser = message.role === "user";

  if (isUser) {
    const text = message.parts
      .filter(isTextUIPart)
      .map((part) => part.text)
      .join("\n");
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-brand-lg rounded-br-sm bg-brand px-4 py-2.5 text-[13.5px] leading-relaxed text-white shadow-brand-sm sm:max-w-[75%]">
          {text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2.5">
      <AgentAvatar />
      <div className="min-w-0 flex-1 space-y-2 sm:max-w-[85%]">
        {message.parts.map((part, index) => {
          const key = `${message.id}-${index}`;

          if (isTextUIPart(part)) {
            if (!part.text.trim()) return null;
            return (
              <div
                key={key}
                className="rounded-brand-lg rounded-tl-sm border border-line bg-white px-4 py-3 text-ink shadow-brand-sm"
              >
                <AgentMessageText text={part.text} />
              </div>
            );
          }

          if (isReasoningUIPart(part)) {
            if (!part.text.trim()) return null;
            return <ReasoningBlock key={key} text={part.text} />;
          }

          if (isToolUIPart(part)) {
            if (HIDDEN_TOOLS.has(getToolName(part))) return null;
            return (
              <ToolCard
                key={key}
                part={part}
                onApproval={onApproval}
                disabled={approvalsDisabled}
              />
            );
          }

          return null;
        })}
      </div>
    </div>
  );
}

export function AgentAvatar() {
  return (
    <div
      aria-hidden
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand"
    >
      <Bot className="h-4 w-4" />
    </div>
  );
}

/** Shown while the agent is working on a reply and nothing has streamed yet. */
export function AgentThinking({ label = "Thinking" }: { label?: string }) {
  return (
    <div className="flex gap-2.5" role="status" aria-live="polite">
      <AgentAvatar />
      <div className="inline-flex items-center gap-2 rounded-brand-lg rounded-tl-sm border border-line bg-white px-4 py-3 text-[13px] text-ink-light shadow-brand-sm">
        <span className="flex gap-1" aria-hidden>
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand motion-reduce:animate-none [animation-delay:-0.3s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand motion-reduce:animate-none [animation-delay:-0.15s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand motion-reduce:animate-none" />
        </span>
        {label}…
      </div>
    </div>
  );
}

function ReasoningBlock({ text }: { text: string }) {
  return (
    <details className="group rounded-brand-md border border-dashed border-line bg-cream-card/50 px-3 py-2 text-[12px] text-ink-light">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 font-semibold text-ink">
        <ChevronDown
          className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
          aria-hidden
        />
        How the assistant worked this out
      </summary>
      <p className="mt-2 whitespace-pre-wrap break-words">{text}</p>
    </details>
  );
}

/** Friendly labels for tool names; unknown tools fall back to a readable name. */
function toolLabel(name: string) {
  const known: Record<string, string> = {
    create_document: "Create draft",
    patch_document: "Update draft",
    update_document: "Update draft",
    query_documents: "Look up content",
    search_documents: "Search content",
    get_sales_report: "Check sales",
    get_review_summary: "Check reviews",
  };
  return (
    known[name] ??
    name.replace(/[_-]+/g, " ").replace(/^\w/, (c) => c.toUpperCase())
  );
}

function isWriteTool(name: string) {
  return /create|patch|update|edit|write|delete|publish/i.test(name);
}

function ToolCard({
  part,
  onApproval,
  disabled,
}: {
  part: AnyToolPart;
  onApproval: (approvalId: string, approved: boolean) => void;
  disabled?: boolean;
}) {
  const name = getToolName(part);
  const Icon = isWriteTool(name) ? PenLine : Search;

  const status: {
    text: string;
    tone: "busy" | "ok" | "warn" | "error" | "muted";
  } =
    part.state === "input-streaming" || part.state === "input-available" ?
      { text: "Working", tone: "busy" }
    : part.state === "approval-requested" ?
      { text: "Needs your approval", tone: "warn" }
    : part.state === "approval-responded" ?
      part.approval.approved ?
        { text: "Approved", tone: "busy" }
      : { text: "Declined", tone: "muted" }
    : part.state === "output-available" ? { text: "Done", tone: "ok" }
    : part.state === "output-denied" ? { text: "Declined", tone: "muted" }
    : { text: "Failed", tone: "error" };

  return (
    <div
      className={cn(
        "rounded-brand-md border bg-white text-[12.5px] shadow-brand-sm",
        status.tone === "warn" ? "border-amber-300" : "border-line",
      )}
    >
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icon className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden />
          <span className="truncate font-semibold text-ink-dark">
            {toolLabel(name)}
          </span>
        </div>
        <ToolStatusPill text={status.text} tone={status.tone} />
      </div>

      {part.input !== undefined && part.state !== "input-streaming" && (
        <ToolDetails label="Details" value={part.input} />
      )}

      {part.state === "output-available" && part.output !== undefined && (
        <ToolDetails label="Result" value={part.output} />
      )}

      {part.state === "output-error" && (
        <p className="border-t border-line px-3 py-2 text-red-700">
          {part.errorText}
        </p>
      )}

      {part.state === "approval-requested" && (
        <div className="flex flex-col gap-2 border-t border-amber-200 bg-amber-50/70 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-amber-900">
            {part.approval.requestReason ??
              "The assistant wants to change your store content. Changes are saved as drafts until you publish."}
          </p>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onApproval(part.approval.id, false)}
              className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-line bg-white px-3 font-semibold text-ink-dark transition-colors hover:border-red-300 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
              Decline
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onApproval(part.approval.id, true)}
              className="inline-flex h-8 items-center gap-1 rounded-[8px] bg-brand px-3 font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" aria-hidden />
              Approve
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ToolStatusPill({
  text,
  tone,
}: {
  text: string;
  tone: "busy" | "ok" | "warn" | "error" | "muted";
}) {
  const Icon =
    tone === "ok" ? CheckCircle2
    : tone === "error" ? AlertTriangle
    : tone === "muted" ? Ban
    : null;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold",
        tone === "busy" && "bg-cream-card text-ink",
        tone === "ok" && "bg-emerald-50 text-emerald-700",
        tone === "warn" && "bg-amber-100 text-amber-800",
        tone === "error" && "bg-red-50 text-red-700",
        tone === "muted" && "bg-cream-card text-ink-light",
      )}
    >
      {tone === "busy" ?
        <Spinner className="size-3" />
      : Icon && <Icon className="h-3 w-3" aria-hidden />}
      {text}
    </span>
  );
}

function ToolDetails({ label, value }: { label: string; value: unknown }) {
  const text =
    typeof value === "string" ? value : JSON.stringify(value, null, 2);
  if (!text || text === "{}") return null;

  return (
    <details className="group border-t border-line">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 px-3 py-1.5 text-[11.5px] font-semibold text-ink-light hover:text-ink">
        <ChevronDown
          className="h-3 w-3 transition-transform group-open:rotate-180"
          aria-hidden
        />
        {label}
      </summary>
      <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-all px-3 pb-2.5 font-mono text-[11px] leading-snug text-ink">
        {text}
      </pre>
    </details>
  );
}
