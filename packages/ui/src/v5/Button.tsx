"use client";

import { useId } from "react";
import { cx } from "../cx";

/**
 * Button (COMPONENTS.md): one primary per screen. primary = `accent` / `on-accent`, secondary = white 8%, ghost = text only. Default is 52px
 * tall (the primary label is 17px), small is 36px; small ones keep the kit's drawn size and still have a 44px tappable area (`hit-44`).
 * Press scales to .97. A disabled button says why: pass `reason` and it is printed under the button and tied to it with aria-describedby.
 * With `href` it is a link; pass `onNavigate` to route client side (this package doesn't know the router).
 */
export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "default" | "small";

type Base = { variant?: ButtonVariant; size?: ButtonSize; icon?: React.ReactNode; children: React.ReactNode; className?: string };
type AsButton = Base & { onClick?: () => void; type?: "button" | "submit"; disabled?: boolean; reason?: string; href?: undefined; onNavigate?: undefined };
type AsLink = Base & { href: string; onNavigate?: () => void; onClick?: undefined; disabled?: undefined; reason?: undefined; type?: undefined };

const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent",
  secondary: "bg-white/8 text-text",
  ghost: "bg-transparent text-text-secondary",
};

/** The classes of a button, for a link or other element that must look like one but has its own behaviour (the landing site's call to action). */
export function buttonClasses(variant: ButtonVariant, size: ButtonSize, extra?: string) {
  return cx(
    "tap duration-fast hit-44 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-semibold",
    size === "small" ? "h-9 px-4 text-callout" : cx("h-13 px-6", variant === "primary" ? "text-headline" : "text-callout"),
    VARIANT[variant],
    "disabled:cursor-not-allowed disabled:bg-surface disabled:text-text-tertiary",
    extra,
  );
}

export function Button(p: AsButton | AsLink) {
  const id = useId();
  const variant = p.variant ?? "primary";
  const size = p.size ?? "default";
  const inner = (
    <>
      {p.icon && <span aria-hidden className="flex size-5 items-center justify-center">{p.icon}</span>}
      {p.children}
    </>
  );
  if (p.href !== undefined) {
    const onNavigate = p.onNavigate;
    return (
      <a
        href={p.href}
        className={buttonClasses(variant, size, p.className)}
        onClick={onNavigate ? (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); onNavigate(); } : undefined}
      >
        {inner}
      </a>
    );
  }
  const why = p.disabled && p.reason ? p.reason : null;
  const button = (
    <button type={p.type ?? "button"} onClick={p.onClick} disabled={p.disabled} aria-describedby={why ? id : undefined} className={buttonClasses(variant, size, why ? "w-full" : p.className)}>
      {inner}
    </button>
  );
  if (!why) return button;
  return (
    <div className={cx("flex flex-col gap-2", p.className)}>
      {button}
      <p id={id} className="text-subhead text-text-secondary">{why}</p>
    </div>
  );
}
