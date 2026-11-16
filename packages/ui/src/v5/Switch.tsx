import { cx } from "../cx";

/**
 * Switch (COMPONENTS.md): 51×31, `accent` when on and white 16% when off, a 27px white knob that moves with `transform` only. A real
 * button with `role="switch"` and `aria-checked`, so Space and Enter flip it. `label` is required: it is what a screen reader says
 * ("Allow intro requests"). The 31px track keeps the kit's size and has a 44px tappable area.
 */
export function Switch({ checked, onChange, label, disabled, className }: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean; className?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx("hit-44 flex h-7.75 w-12.75 shrink-0 items-center rounded-full p-0.5 transition-colors duration-fast ease-circuit disabled:opacity-50", checked ? "bg-accent" : "bg-white/16", className)}
    >
      <span aria-hidden className={cx("size-6.75 rounded-full bg-white shadow-knob transition-transform duration-fast ease-circuit", checked && "translate-x-5")} />
    </button>
  );
}
