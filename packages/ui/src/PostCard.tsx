"use client";

import { ExternalLink, MoreHorizontal } from "lucide-react";
import { Avatar } from "./Avatar";
import { VerifiedBadge } from "./Badge";
import { Chip } from "./Chip";
import { ClampedText } from "./ClampedText";
import { MediaPager } from "./MediaPager";
import { ReactionBar, type ReactionKind } from "./ReactionBar";
import type { PostView } from "./types";
import { cx } from "./cx";

type Props = {
  post: PostView;
  onReact: (k: ReactionKind, on: boolean) => void;
  onMore: () => void;
  onOpenAuthor?: () => void;
  priority?: boolean;
  /** Reactions to leave out ("intro_me" for under-18 members). */
  hideReactions?: ReactionKind[];
  className?: string;
};

/** A build log. Media runs edge to edge; text shows two full lines until "more". Not a card: the feed (FeedItem) draws the hairline. */
export function PostCard({ post, onReact, onMore, onOpenAuthor, priority, hideReactions, className }: Props) {
  const a = post.author;
  let host = "";
  try { host = post.link ? new URL(post.link).hostname.replace(/^www\./, "") : ""; } catch { host = post.link; }
  return (
    <article className={cx("flex flex-col gap-3", className)}>
      <header className="flex items-center gap-4 px-4 lg:px-0">
        <button onClick={onOpenAuthor} disabled={!onOpenAuthor || a.bot} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <Avatar id={a.id} name={a.name} src={a.photo} size={40} />
          <span className="min-w-0">
            <span className="t-body block font-semibold">{a.name} {a.bot ? <span className="t-subhead font-normal text-text-muted">Bot</span> : <VerifiedBadge level={a.level} />}</span>
            <span className="t-subhead block text-text-muted">{a.bot ? `News${post.source ? ` · ${post.source}` : ""}` : [a.headline || a.role, a.place].filter(Boolean).join(", ")} · {post.when}</span>
          </span>
        </button>
        <button onClick={onMore} aria-label="More options" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-text-muted lg:mr-0">
          <MoreHorizontal size={20} strokeWidth={1.75} />
        </button>
      </header>
      {/* On a phone the picture comes first and runs edge to edge; on desktop the words come first (Desktop.dc.html). */}
      <div className="order-2 lg:order-3 lg:overflow-hidden lg:rounded-card"><MediaPager media={post.media} priority={priority} /></div>
      <div className="order-3 flex flex-col gap-3 px-4 lg:order-2 lg:px-0 empty:hidden">
        <ClampedText text={post.body} />
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">{post.tags.map((t) => <Chip key={t} label={t} />)}</div>
        )}
        {post.link && (
          <a href={post.link} target="_blank" rel="noopener noreferrer nofollow" className="flex min-h-12 items-center gap-3 rounded-card bg-surface-2 px-4 py-2">
            <ExternalLink size={20} strokeWidth={1.75} className="shrink-0 text-text-muted" aria-hidden />
            <span className="t-body min-w-0 break-all">{host}</span>
          </a>
        )}
      </div>
      {!post.mine && <div className="order-4 px-4 lg:px-0"><ReactionBar active={post.reactions} onToggle={onReact} hide={a.bot ? ["intro_me", "lets_talk"] : hideReactions} /></div>}
    </article>
  );
}
