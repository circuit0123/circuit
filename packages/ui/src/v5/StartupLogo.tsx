"use client";

import { useState } from "react";
import { cx } from "../cx";
import { tintFor } from "./Avatar";
import { isBrandfetch } from "./brandfetch";

/**
 * Startup logo (COMPONENTS.md): a rounded square (radius 27% of its size) with a 1px inner hairline. A claimed startup shows the logo it
 * uploaded; anything else, or a logo that fails to load, shows a lettermark tile (the first letter on a tint). `src` is the final address,
 * so where it comes from (the upload, or Brandfetch for a listed startup, see brandfetch.ts) doesn't change this component, except the
 * referrer: Brandfetch refuses requests without one, so its images send the origin only (`strict-origin`); every other image sends none.
 * Decorative: the startup's name is always written next to it.
 */
export type LogoSize = 28 | 36 | 40 | 44 | 64;

const SIZE: Record<LogoSize, string> = { 28: "size-7 text-caption", 36: "size-9 text-subhead", 40: "size-10 text-callout", 44: "size-11 text-callout", 64: "size-16 text-title2" };

export function StartupLogo({ id, name, src, size = 40, className }: { id: number | string; name: string; src?: string | null; size?: LogoSize; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const show = src && failed !== src;
  return (
    <span
      aria-hidden
      data-initial={show ? undefined : name.trim().charAt(0).toUpperCase()}
      className={cx("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[27%] font-semibold ring-1 ring-inset ring-white/8", SIZE[size], show ? "bg-surface-raised" : cx(tintFor(id), "after:content-[attr(data-initial)]"), className)}
    >
      {show && <img src={src} alt="" referrerPolicy={isBrandfetch(src) ? "strict-origin" : "no-referrer"} onError={() => setFailed(src)} className="size-full object-cover" />}
    </span>
  );
}
