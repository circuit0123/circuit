"use client";

import { useId } from "react";
import { cx } from "../cx";

/**
 * Text field, text area and code field (COMPONENTS.md): a visible 13px/500 label above (never the placeholder as the label), 52px tall,
 * `surface` fill, a 1px `border`, radius `md`. `error` turns the border `danger` and prints the message under the field, tied to it with
 * `aria-invalid` and `aria-describedby`; `hint` is the quiet line under it. The invite code is Geist Mono at 22px with 0.12em tracking.
 */
type Shared = { label: string; hint?: string; error?: string; className?: string };

const BOX = "w-full rounded-md border bg-surface text-text placeholder:text-text-tertiary disabled:opacity-60";

function Shell({ id, label, hint, error, className, children }: Shared & { id: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-subhead font-medium text-text-secondary">{label}</label>
      {children}
      {error ? <p id={`${id}-msg`} className="mt-2 text-subhead text-danger">{error}</p> : hint ? <p id={`${id}-msg`} className="mt-2 text-subhead text-text-secondary">{hint}</p> : null}
    </div>
  );
}

type InputProps = Shared & Omit<React.InputHTMLAttributes<HTMLInputElement>, "className" | "id">;

export function Field({ label, hint, error, className, ...rest }: InputProps) {
  const id = useId();
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-msg` : undefined} className={cx(BOX, "h-13 px-4 text-body", error ? "border-danger" : "border-border")} {...rest} />
    </Shell>
  );
}

/** The invite code: mono, wide tracking, capitals, no autocorrect. */
export function CodeField({ label, hint, error, className, ...rest }: InputProps) {
  const id = useId();
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <input
        id={id}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={cx(BOX, "h-13 px-4 font-mono text-code", error ? "border-danger" : "border-border")}
        {...rest}
      />
    </Shell>
  );
}

type AreaProps = Shared & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "className" | "id">;

export function TextArea({ label, hint, error, className, rows = 3, ...rest }: AreaProps) {
  const id = useId();
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <textarea id={id} rows={rows} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-msg` : undefined} className={cx(BOX, "block resize-none p-3 text-body", error ? "border-danger" : "border-border")} {...rest} />
    </Shell>
  );
}
