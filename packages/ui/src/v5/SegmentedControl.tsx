"use client";

import { useId, useRef } from "react";
import { cx } from "../cx";

/**
 * Segmented control (COMPONENTS.md): a `surface` track with 2px padding and radius 11; segments are 36px tall (each with a 44px tappable
 * area) with radius 9. Selected = white 12% and `text`. A `tablist` of `tab`s: Left, Right, Home and End move the selection, and only the
 * selected tab is in the tab order. `controls` names the panel each tab owns, when there is one.
 */
export function SegmentedControl({ items, value, onChange, label, controls, className }: { items: { id: string; label: string }[]; value: string; onChange: (id: string) => void; label: string; controls?: (id: string) => string; className?: string }) {
  const base = useId();
  const tabs = useRef<Record<string, HTMLButtonElement | null>>({});
  const move = (to: number) => {
    const next = items[(to + items.length) % items.length];
    onChange(next.id);
    tabs.current[next.id]?.focus();
  };
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const key = e.key;
    if (key === "ArrowRight") move(i + 1);
    else if (key === "ArrowLeft") move(i - 1);
    else if (key === "Home") move(0);
    else if (key === "End") move(items.length - 1);
    else return;
    e.preventDefault();
  };
  return (
    <div role="tablist" aria-label={label} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }} className={cx("grid gap-0.5 rounded-track bg-surface p-0.5", className)}>
      {items.map((it, i) => {
        const on = it.id === value;
        return (
          <button
            key={it.id}
            ref={(el) => { tabs.current[it.id] = el; }}
            type="button"
            role="tab"
            id={`${base}-${it.id}`}
            aria-selected={on}
            aria-controls={controls?.(it.id)}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(it.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={cx("tap duration-fast hit-44 h-9 rounded-segment text-subhead", on ? "bg-white/12 font-semibold text-text" : "font-medium text-text-secondary")}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}
