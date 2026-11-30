"use client";

import { ClampedText, MediaPager, type PostView, type ReactionKind } from "@circuit/ui";
import { CircuitTile, HeartIcon, IntroIcon, MoreIcon, Post, PostAction, ReplyIcon, Tag } from "@circuit/ui/v5";
import { ExternalLink } from "lucide-react";

type Props = {
  post: PostView;
  onReact: (k: ReactionKind, on: boolean) => void;
  onMore: () => void;
  onOpenAuthor?: () => void;
  hideReactions?: ReactionKind[];
};

const REACTIONS: { kind: ReactionKind; label: string; icon: React.ReactNode }[] = [
  { kind: "helpful", label: "Helpful", icon: <HeartIcon size={20} /> },
  { kind: "intro_me", label: "Intro me", icon: <IntroIcon size={20} /> },
  { kind: "lets_talk", label: "Let's talk", icon: <ReplyIcon size={20} /> },
];

/**
 * A build log as the kit's post (Home.dc.html). The reactions are Circuit's own: Helpful, Intro me and Let's talk, with no counts
 * (F15), where the kit draws Like, Reply and Intro. Same data and behaviour as PostCard.
 */
export function PostFeedItem({ post, onReact, onMore, onOpenAuthor, hideReactions }: Props) {
  const a = post.author;
  let host = "";
  try { host = post.link ? new URL(post.link).hostname.replace(/^www\./, "") : ""; } catch { host = post.link ?? ""; }
  const bot = !!a.bot;
  const reactions = bot ? REACTIONS.filter((r) => r.kind === "helpful") : REACTIONS;
  const hasAttachment = post.media.length > 0 || post.tags.length > 0 || !!post.link;
  return (
    <Post
      author={{ id: a.id, name: a.name, photo: a.photo }}
      avatar={bot ? <CircuitTile size={36} /> : undefined}
      bot={bot}
      vouched={a.level >= 2}
      badgeLabel="Verified"
      meta={bot ? `News${post.source ? ` · ${post.source}` : ""} · ${post.when}` : `${[a.headline || a.role, a.place].filter(Boolean).join(", ")} · ${post.when}`}
      onOpenAuthor={bot ? undefined : onOpenAuthor}
      menu={<button type="button" aria-label="More options" onClick={onMore} className="tap duration-fast hit-44 flex size-11 items-center justify-center text-text-secondary"><MoreIcon size={20} /></button>}
      attachment={hasAttachment ? (
        <div className="flex flex-col gap-3">
          {post.media.length > 0 && <div className="overflow-hidden rounded-md"><MediaPager media={post.media} priority={false} /></div>}
          {post.tags.length > 0 && <ul className="flex flex-wrap gap-2">{post.tags.map((t) => <li key={t}><Tag tone="accent">{t}</Tag></li>)}</ul>}
          {post.link && (
            <a href={post.link} target="_blank" rel="noopener noreferrer nofollow" className="flex min-h-12 items-center gap-3 rounded-md border border-border px-4 py-2 text-body">
              <ExternalLink size={18} strokeWidth={1.75} className="shrink-0 text-icon-muted" aria-hidden />
              <span className="min-w-0 break-all">{host}</span>
            </a>
          )}
        </div>
      ) : undefined}
      actions={post.mine ? undefined : reactions.filter((r) => !hideReactions?.includes(r.kind)).map((r) => {
        const on = post.reactions.includes(r.kind);
        return <PostAction key={r.kind} label={r.label} icon={r.icon} active={on} onClick={() => onReact(r.kind, !on)} />;
      })}
    >
      <ClampedText text={post.body} />
    </Post>
  );
}
