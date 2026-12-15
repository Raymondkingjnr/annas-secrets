"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ProductTab = { id: string; label: string; content: ReactNode };

// Accessible tabs (arrow keys move between tabs), styled like an underline tab bar.
const ProductTabs = ({ tabs }: { tabs: ProductTab[] }) => {
  const [active, setActive] = useState(tabs[0]?.id);
  const baseId = useId();

  const focusTab = (index: number) => {
    const tab = tabs[(index + tabs.length) % tabs.length];
    if (!tab) return;
    setActive(tab.id);
    document.getElementById(`${baseId}-tab-${tab.id}`)?.focus();
  };

  return (
    <div className="overflow-hidden rounded-[20px] border border-line bg-white">
      <div className="overflow-x-auto px-4 md:px-11">
        <div
          role="tablist"
          aria-label="Product information"
          className="flex w-max min-w-full items-end gap-0.5 border-b border-line"
        >
          {tabs.map((tab, i) => {
            const selected = tab.id === active;
            return (
              <button
                key={tab.id}
                id={`${baseId}-tab-${tab.id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(tab.id)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight") focusTab(i + 1);
                  if (e.key === "ArrowLeft") focusTab(i - 1);
                }}
                className={cn(
                  "whitespace-nowrap border-b-[1px] px-2.5 py-2 text-[13px] font-semibold transition-colors md:px-3",
                  selected ?
                    "border-brand text-brand"
                  : "border-transparent text-ink-dark hover:text-ink",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`${baseId}-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={tab.id !== active}
          className="px-5 py-4 md:px-11"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
};

export default ProductTabs;
