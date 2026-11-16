import { cx } from "../cx";

/**
 * Tag, a read-only label (COMPONENTS.md): 24px, 12px/500. neutral = "Listed", "Waiting", "Bot"; accent = "New", "Hiring 2", "On Circuit";
 * highlight = dates only. Status is never shown by colour alone: the words carry the meaning.
 */
export type TagTone = "neutral" | "accent" | "highlight";

const TONE: Record<TagTone, string> = {
  neutral: "bg-surface-raised text-text-secondary",
  accent: "bg-accent-soft text-accent-soft-text",
  highlight: "bg-tint-warm-bg text-highlight",
};

export function Tag({ tone = "neutral", children, className }: { tone?: TagTone; children: React.ReactNode; className?: string }) {
  return <span className={cx("inline-flex h-6 shrink-0 items-center rounded-tag px-2 text-caption", TONE[tone], className)}>{children}</span>;
}
