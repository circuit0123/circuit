import { cx } from "../cx";

/**
 * Avatar (COMPONENTS.md): a photo when the person has one, otherwise initials on a tint (green, warm or cool) picked by a stable hash of
 * the id, so the same person is always the same colour. Decorative (`aria-hidden`): the name is always written next to it.
 * 32 is the Home header's size, between the kit's 28 and 36; 20 is the voucher line on an invite card; 48 is the Inbox row.
 */
export type AvatarSize = 20 | 28 | 32 | 36 | 44 | 48 | 64 | 80;

const SIZE: Record<AvatarSize, string> = {
  20: "size-5 text-micro",
  28: "size-7 text-caption",
  32: "size-8 text-caption",
  36: "size-9 text-subhead",
  44: "size-11 text-callout",
  48: "size-12 text-headline",
  64: "size-16 text-title2",
  80: "size-20 text-title1",
};
const TINT = ["bg-tint-green-bg text-tint-green-fg", "bg-tint-warm-bg text-tint-warm-fg", "bg-tint-cool-bg text-tint-cool-fg"];

/** The same id always gives the same tint. */
export const tintFor = (id: number | string): string => {
  const s = String(id);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return TINT[h % TINT.length];
};

/** "Riya Sharma" → "RS", "Riya" → "R". */
export const initialsOf = (name: string): string => {
  const w = name.trim().split(/\s+/).filter(Boolean);
  if (w.length === 0) return "";
  return (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase();
};

export function Avatar({ id, name, src, size = 44, className }: { id: number | string; name: string; src?: string | null; size?: AvatarSize; className?: string }) {
  return (
    // The initials are drawn by CSS (data-initials), not written as text: an avatar is decoration, and a link that holds one is named by
    // its aria-label, which axe would otherwise compare with the letters.
    <span
      aria-hidden
      data-initials={src ? undefined : initialsOf(name)}
      className={cx("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold", SIZE[size], src ? "bg-surface-raised" : cx(tintFor(id), "after:content-[attr(data-initials)]"), className)}
    >
      {src && <img src={src} alt="" className="size-full object-cover" />}
    </span>
  );
}
