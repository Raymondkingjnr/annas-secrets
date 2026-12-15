"use client";

import React from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type UiFilterSelectOption<T extends string = string> = {
  value: T;
  label: string;
  /** Optional muted text on the right, e.g. a product count. */
  meta?: string | number;
};

type UiFilterSelectProps<T extends string> = {
  id?: string;
  value: T;
  onChange: (value: T) => void;
  options: UiFilterSelectOption<T>[];
  /** Accessible name for the control (also used as the chip label when nothing is selected). */
  label: string;
  /** Text shown when `value` matches no option. Defaults to `label`. */
  placeholder?: string;
  /**
   * outline — bordered white input (desktop "Sort by").
   * chip    — soft pill used in the mobile filter bar.
   */
  variant?: "outline" | "chip";
  /** Which edge of the trigger the panel lines up with. */
  align?: "start" | "end";
  /** Marks a chip as "filter applied" (brand tint). */
  active?: boolean;
  disabled?: boolean;
  /** Portal menu to document.body (true by default). Set false inside transformed dialogs. */
  portal?: boolean;
  className?: string;
  menuClassName?: string;
};

type MenuPosition = {
  top: number;
  left?: number;
  right?: number;
  minWidth: number;
};

const GAP = 8; // space between trigger and panel
const EDGE = 12; // keep panel this far from the viewport sides

function UiFilterSelect<T extends string>({
  id: triggerId,
  value,
  onChange,
  options,
  label,
  placeholder,
  variant = "outline",
  align = "start",
  active,
  disabled,
  portal = true,
  className,
  menuClassName,
}: UiFilterSelectProps<T>) {
  const id = React.useId();
  const listboxId = `${id}-listbox`;
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);

  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const [position, setPosition] = React.useState<MenuPosition | null>(null);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  // Fixed positioning, so the panel is never clipped by a scrolling parent
  // (the mobile chip bar scrolls horizontally).
  const measure = React.useCallback((): MenuPosition | null => {
    const el = triggerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const top = rect.bottom + GAP;
    const minWidth = Math.max(rect.width, 180);

    if (align === "end") {
      return { top, right: Math.max(EDGE, vw - rect.right), minWidth };
    }
    return {
      top,
      left: Math.max(EDGE, Math.min(rect.left, vw - minWidth - EDGE)),
      minWidth,
    };
  }, [align]);

  const openMenu = (index = selectedIndex >= 0 ? selectedIndex : 0) => {
    if (disabled || options.length === 0) return;
    if (portal) {
      setPosition(measure());
    } else {
      setPosition({ top: 0, minWidth: 180 });
    }
    setActiveIndex(index);
    setOpen(true);
  };

  const closeMenu = (refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  const choose = (index: number) => {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    closeMenu();
  };

  // Focus the list when it opens so keyboard handling works.
  React.useEffect(() => {
    if (open) listRef.current?.focus({ preventScroll: true });
  }, [open]);

  // Keep the active option in view.
  React.useEffect(() => {
    if (!open || activeIndex < 0) return;
    const node = listRef.current?.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`,
    );
    node?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  // Close on outside click, page scroll or resize.
  React.useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        listRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onScroll = (event: Event) => {
      if (listRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    const onResize = () => setOpen(false);

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  const onTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      if (event.key === "ArrowUp") {
        openMenu(selectedIndex >= 0 ? selectedIndex : options.length - 1);
      } else {
        openMenu();
      }
    }
  };

  const onListKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    const last = options.length - 1;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex((i) => (i >= last ? 0 : i + 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex((i) => (i <= 0 ? last : i - 1));
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(last);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(activeIndex);
        break;
      case "Escape":
        event.preventDefault();
        closeMenu();
        break;
      case "Tab":
        closeMenu(false);
        break;
      default: {
        // Type-ahead: jump to the next option starting with the typed letter.
        if (event.key.length === 1 && /\S/.test(event.key)) {
          const key = event.key.toLowerCase();
          const order = [
            ...options.slice(activeIndex + 1),
            ...options.slice(0, activeIndex + 1),
          ];
          const match = order.find((o) =>
            o.label.toLowerCase().startsWith(key),
          );
          if (match) setActiveIndex(options.indexOf(match));
        }
      }
    }
  };

  const display = selected?.label ?? placeholder ?? label;
  const isChip = variant === "chip";
  const isActive = active ?? (isChip && selectedIndex > 0);

  const menu =
    open && position ?
      <ul
        ref={listRef}
        id={listboxId}
        role="listbox"
        tabIndex={-1}
        aria-label={label}
        aria-activedescendant={
          activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined
        }
        onKeyDown={onListKeyDown}
        style={
          portal ?
            {
              position: "fixed",
              top: position.top,
              left: position.left,
              right: position.right,
              minWidth: position.minWidth,
            }
          : {
              position: "absolute",
              top: "calc(100% + 6px)",
              left: align === "end" ? undefined : 0,
              right: align === "end" ? 0 : undefined,
              minWidth: "100%",
            }
        }
        className={cn(
          "pointer-events-auto z-[1000] max-h-[300px] max-w-[calc(100vw-24px)] overflow-y-auto overscroll-contain",
          "rounded-[10px] border border-line bg-white p-1.5 shadow-brand-md outline-none",
          "animate-in fade-in-0 zoom-in-95 slide-in-from-top-1 duration-150 motion-reduce:animate-none",
          menuClassName,
        )}
      >
        {options.map((option, index) => {
          const isSelected = index === selectedIndex;
          const isFocused = index === activeIndex;
          return (
            <li
              key={option.value}
              id={`${id}-option-${index}`}
              data-index={index}
              role="option"
              aria-selected={isSelected}
              onPointerMove={() => setActiveIndex(index)}
              onClick={() => choose(index)}
              className={cn(
                "flex cursor-pointer select-none items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] text-ink-dark transition-colors",
                isFocused && "bg-cream-page",
                isSelected && "font-semibold text-brand",
              )}
            >
              <span
                className="flex h-4 w-4 shrink-0 items-center justify-center"
                aria-hidden
              >
                {isSelected && <Check className="h-4 w-4" />}
              </span>
              <span className="flex-1 whitespace-nowrap">{option.label}</span>
              {option.meta !== undefined && (
                <span className="text-[11px] font-normal text-ink-light">
                  {option.meta}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    : null;

  const trigger = (
    <button
      id={triggerId}
      ref={triggerRef}
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={open ? listboxId : undefined}
      aria-label={selected ? `${label}: ${selected.label}` : label}
      disabled={disabled}
      onClick={() => (open ? closeMenu(false) : openMenu())}
      onKeyDown={onTriggerKeyDown}
      className={cn(
        "inline-flex items-center justify-between gap-2 whitespace-nowrap transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-1",
        "disabled:cursor-not-allowed disabled:opacity-50",
        isChip ?
          cn(
            "h-8 shrink-0 rounded-[8px] px-3 text-[12px] font-medium active:scale-95 motion-reduce:active:scale-100",
            isActive ?
              "bg-brand-subtle text-brand"
            : "bg-cream-card text-ink-dark",
          )
        : cn(
            "h-9 min-w-[150px] rounded-[8px] border bg-white px-3 text-[13px] text-ink-dark",
            open ? "border-brand" : "border-line hover:border-ink-light/50",
          ),
        className,
      )}
    >
      <span className="truncate">{display}</span>
      <ChevronDown
        aria-hidden
        className={cn(
          "shrink-0 transition-transform duration-200",
          isChip ? "h-3 w-3" : "h-4 w-4 text-ink-light",
          open && "rotate-180",
        )}
      />
    </button>
  );

  if (!portal) {
    return (
      <div className="relative">
        {trigger}
        {menu}
      </div>
    );
  }

  return (
    <>
      {trigger}
      {menu && typeof document !== "undefined" ?
        createPortal(menu, document.body)
      : null}
    </>
  );
}

export default UiFilterSelect;
