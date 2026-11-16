import { cx } from "../cx";
import { PlusIcon } from "./icons";

/**
 * Stepper (Settings, "Max requests per week"): − / value / + in 36px buttons (each with a 44px tappable area), labelled "Fewer" and
 * "More" as in the kit and disabled at `min` and `max`. The group is named by `label`, and a polite live region says "<label>: <value>"
 * after each change; the drawn number is hidden from screen readers so it isn't read twice.
 */
export function Stepper({ label, value, min, max, onChange, step = 1, className }: { label: string; value: number; min: number; max: number; onChange: (next: number) => void; step?: number; className?: string }) {
  const btn = "tap duration-fast hit-44 flex size-9 items-center justify-center rounded-sm bg-surface-raised text-text disabled:text-text-tertiary disabled:opacity-60";
  return (
    <div role="group" aria-label={label} className={cx("flex items-center gap-1", className)}>
      <button type="button" aria-label="Fewer" disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))} className={btn}>
        <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden><path d="M6 12h12" /></svg>
      </button>
      <span aria-hidden className="w-7 text-center text-headline text-text">{value}</span>
      <button type="button" aria-label="More" disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))} className={btn}>
        <PlusIcon size={20} strokeWidth={2} />
      </button>
      <span role="status" className="sr-only">{`${label}: ${value}`}</span>
    </div>
  );
}
