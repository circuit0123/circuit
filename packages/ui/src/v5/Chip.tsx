import { cx } from "../cx";
import { CheckIcon } from "./icons";

/**
 * Chip, a filter or a choice (COMPONENTS.md): 36px, full radius. Off = 1px `border`, on = `accent-soft` fill, `accent-soft-text`, an accent
 * border and a 14px check, so "selected" is never colour alone. `aria-pressed`. Chips sit in a row with an 8px gap.
 */
export function Chip({ label, selected, onToggle, className }: { label: string; selected: boolean; onToggle: (next: boolean) => void; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onToggle(!selected)}
      className={cx(
        "tap duration-fast hit-44 flex h-9 items-center gap-1.5 rounded-full border px-3 text-subhead font-medium",
        selected ? "border-accent bg-accent-soft text-accent-soft-text" : "border-border text-text",
        className,
      )}
    >
      {selected && <CheckIcon size={14} strokeWidth={2.4} />}
      {label}
    </button>
  );
}
