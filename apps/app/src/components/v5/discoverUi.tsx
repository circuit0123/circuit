"use client";

import { Avatar, StartupLogo, Tag } from "@circuit/ui/v5";
import Link from "next/link";
import { hiringState, kmOrNull, metaLine, roleHref, startupHref, type JobRow, type PersonTile, type StartupTile } from "@/data";

/** One row of Discover (Discover.dc.html): a 44px mark, a title, a meta line, and one tag or note on the right. No box around it. */
function Shell({ href, onClick, leading, title, meta, trailing, note }: {
  href?: string; onClick?: () => void; leading: React.ReactNode; title: string; meta?: string; trailing?: React.ReactNode; note?: string;
}) {
  const body = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-headline">{title}</span>
        {meta && <span className="block truncate text-subhead text-text-secondary">{meta}</span>}
        {note && <span className="block truncate text-subhead text-text-secondary">{note}</span>}
      </span>
      {trailing}
    </>
  );
  const cls = "tap duration-fast flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left";
  return (
    <li>
      {href ? <Link href={href} className={cls}>{body}</Link> : <button type="button" onClick={onClick} className={cls}>{body}</button>}
    </li>
  );
}

/** "Hiring 2" (accent), else "On Circuit" for a claimed startup, else "Listed" (it came from public sources): the words say which. */
export function startupTag(s: StartupTile): { tone: "accent" | "neutral"; text: string } {
  const state = hiringState(s);
  if (state === "roles") return { tone: "accent", text: `Hiring ${s.openRoles}` };
  if (state !== "none") return { tone: "accent", text: "Hiring" };
  return { tone: "neutral", text: s.verified ? "On Circuit" : "Listed" };
}

export function StartupRow({ startup: s }: { startup: StartupTile }) {
  const tag = startupTag(s);
  return (
    <Shell
      href={startupHref(s.id)}
      leading={<StartupLogo id={s.id} name={s.name} src={s.logo} size={44} />}
      title={s.name}
      meta={metaLine(s.sector, s.area, kmOrNull(s.km))}
      trailing={<Tag tone={tag.tone}>{tag.text}</Tag>}
    />
  );
}

export function RoleRow({ job: j, showStartup = true }: { job: JobRow; showStartup?: boolean }) {
  return (
    <Shell
      href={roleHref(j.id)}
      leading={showStartup ? <StartupLogo id={j.startupId} name={j.startup} src={j.logo} size={44} /> : undefined}
      title={j.title}
      meta={showStartup ? metaLine(j.startup, j.sector, kmOrNull(j.km)) : metaLine(j.kind, j.stipend)}
      note={showStartup ? metaLine(j.stipend ?? "Stipend not listed", j.applied ? "Applied" : j.fit) : j.applied ? "Applied" : (j.fit ?? undefined)}
    />
  );
}

/** A person: their photo or initials, name, what they do, and the match in words. `onOpen` asks for an intro; `href` opens their profile. */
export function PersonRow({ person: p, href, onOpen }: { person: PersonTile; href?: string | null; onOpen?: () => void }) {
  return (
    <Shell
      href={href ?? undefined}
      onClick={href ? undefined : onOpen}
      leading={<Avatar id={p.id} name={p.name} src={p.photo} size={44} />}
      title={p.name}
      meta={p.line}
      note={p.fit ?? undefined}
      trailing={p.bridge ? <Tag>Bridge</Tag> : undefined}
    />
  );
}
