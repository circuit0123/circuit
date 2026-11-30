import type { ReactNode } from "react";
import { cx } from "@circuit/ui/cx";

/** Landing-only pieces of the home page's look (design/pm/screens/PMLanding.dc.html), moved here from the deleted PM package. */

/** Two-line display headline; the second line is outlined. One per screen. */
export function BigHeadline({ first, second, as: Tag = "h1", className }: { first: string; second?: string; as?: "h1" | "h2"; className?: string }) {
  return (
    <Tag className={cx("m-0 font-bold leading-[0.97] tracking-[-0.055em] text-[clamp(60px,9vw,132px)]", className)}>
      {first}
      {second && (
        <>
          <br />
          <span style={{ color: "transparent", WebkitTextStroke: "1.5px var(--text-secondary)" }}>{second}</span>
        </>
      )}
    </Tag>
  );
}

/** The rotated emerald band behind content. Decorative. The parent needs `relative overflow-hidden`. */
export function EmeraldBand({ className, rotate = -6 }: { className?: string; rotate?: number }) {
  return <div aria-hidden className={cx("pointer-events-none absolute bg-brand", className)} style={{ transform: `rotate(${rotate}deg)` }} />;
}

/** Geist Mono uppercase label. 12px minimum. */
export function MonoLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("font-mono text-[12px] uppercase tracking-[0.02em] text-text-secondary", className)}>{children}</span>;
}
