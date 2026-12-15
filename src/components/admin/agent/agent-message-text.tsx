import React from "react";

/**
 * Small, safe Markdown subset for agent replies: paragraphs, "-"/"*"/"1."
 * lists, **bold** and `code`. Renders React nodes only (no HTML injection).
 */
export default function AgentMessageText({ text }: { text: string }) {
  const blocks = toBlocks(text);

  return (
    <div className="space-y-2 break-words text-[13.5px] leading-relaxed">
      {blocks.map((block) => {
        if (block.kind === "ul" || block.kind === "ol") {
          const List = block.kind === "ul" ? "ul" : "ol";
          return (
            <List
              key={block.key}
              className={
                block.kind === "ul" ?
                  "list-disc space-y-1 pl-5"
                : "list-decimal space-y-1 pl-5"
              }
            >
              {block.lines.map((line, i) => (
                <li key={`${block.key}-${i}`}>{renderInline(line)}</li>
              ))}
            </List>
          );
        }
        return (
          <p key={block.key} className="whitespace-pre-wrap">
            {renderInline(block.lines.join("\n"))}
          </p>
        );
      })}
    </div>
  );
}

type Block = { key: string; kind: "p" | "ul" | "ol"; lines: string[] };

const UL = /^\s*[-*]\s+/;
const OL = /^\s*\d+[.)]\s+/;

function toBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let current: Block | null = null;

  text.split("\n").forEach((raw, index) => {
    const kind: Block["kind"] =
      UL.test(raw) ? "ul"
      : OL.test(raw) ? "ol"
      : "p";
    const line = raw.replace(kind === "ul" ? UL : OL, "");

    if (raw.trim() === "") {
      current = null;
      return;
    }
    if (!current || current.kind !== kind) {
      current = { key: `b${index}`, kind, lines: [] };
      blocks.push(current);
    }
    current.lines.push(kind === "p" ? raw : line);
  });

  return blocks;
}

function renderInline(text: string): React.ReactNode[] {
  // Split on **bold** and `code`, keeping the delimiters.
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((piece, i) => {
    if (piece.startsWith("**") && piece.endsWith("**") && piece.length > 4) {
      return (
        <strong key={i} className="font-semibold text-ink-dark">
          {piece.slice(2, -2)}
        </strong>
      );
    }
    if (piece.startsWith("`") && piece.endsWith("`") && piece.length > 2) {
      return (
        <code
          key={i}
          className="rounded bg-cream-card px-1 py-0.5 font-mono text-[12px] text-ink-dark"
        >
          {piece.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{piece}</React.Fragment>;
  });
}
