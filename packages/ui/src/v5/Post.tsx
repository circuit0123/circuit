import { cx } from "../cx";
import { Avatar } from "./Avatar";
import { VouchIcon } from "./icons";
import { Tag } from "./Tag";

/**
 * Post (COMPONENTS.md): a 36px avatar and a column with the name (600), then the vouched icon or a Bot tag, then "· meta" in secondary
 * text; the body; an optional attachment; and a row of actions. Rows are separated by a 1px `border` line. The action row is a slot:
 * Circuit's reactions are Helpful, Intro me and Let's talk with no public counts (F15), so the screen fills it with PostAction.
 */
type Props = {
  author: { id: number | string; name: string; photo?: string | null };
  /** Replaces the author's avatar, e.g. the Circuit tile for pip. */
  avatar?: React.ReactNode;
  /** The author is verified. */
  vouched?: boolean;
  /** An account run by Circuit (pip): shows a Bot tag instead. */
  bot?: boolean;
  meta: string;
  /** What the verified icon says to a screen reader. "Vouched" when someone vouches for the author, "Verified" for a verification level. */
  badgeLabel?: string;
  /** Opens the author's profile. The name becomes the button. */
  onOpenAuthor?: () => void;
  /** A control at the end of the first line, such as a "More options" button. */
  menu?: React.ReactNode;
  children: React.ReactNode;
  attachment?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
};

export function Post({ author, avatar, vouched, bot, meta, badgeLabel = "Vouched", onOpenAuthor, menu, children, attachment, actions, className }: Props) {
  return (
    <article className={cx("flex gap-3 border-b border-border px-4 py-3", className)}>
      {avatar ?? <Avatar id={author.id} name={author.name} src={author.photo ?? null} size={36} />}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-body">
          {onOpenAuthor ? <button type="button" onClick={onOpenAuthor} className="hit-44 shrink-0 text-left font-semibold">{author.name}</button> : <span className="shrink-0 font-semibold">{author.name}</span>}
          {bot ? <Tag>Bot</Tag> : vouched && <span className="text-accent"><VouchIcon size={14} strokeWidth={2.2} label={badgeLabel} /></span>}
          <span className="min-w-0 flex-1 truncate text-text-secondary">· {meta}</span>
          {menu && <span className="-my-2 -mr-2 shrink-0">{menu}</span>}
        </div>
        <div className="mt-1 text-body">{children}</div>
        {attachment && <div className="mt-2.5">{attachment}</div>}
        {actions && <div className="-ml-3 mt-0.5 flex gap-1">{actions}</div>}
      </div>
    </article>
  );
}

/** One action in a post's row: 40px tall, 12px side padding, an icon and a word. `active` colours it with `highlight` (a reaction you made). */
export function PostAction({ label, icon, active, onClick }: { label: string; icon: React.ReactNode; active?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={cx("tap duration-fast hit-44 flex h-10 items-center gap-1.5 px-3 text-subhead", active ? "text-highlight" : "text-text-secondary")}>
      <span aria-hidden>{icon}</span>
      {label}
    </button>
  );
}
