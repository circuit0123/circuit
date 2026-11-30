"use client";

import { PrivateBadge, VerifiedBadge } from "@circuit/ui";
import { Avatar, Tag } from "@circuit/ui/v5";
import type { ChipItem } from "@/data";

/** The top of a profile (Profile.dc.html): 80px avatar, name with its badge, one line, the bio. Same for your own and other people's. */
export function ProfileHeroV5({ id, name, level, line, org, photo, bio, minor }: { id: number; name: string; level: number; line: string; org?: string | null; photo: string | null; bio?: string; minor?: boolean }) {
  return (
    <section aria-label={name} className="enter px-4 pt-4">
      <Avatar id={id} name={name} src={photo} size={80} />
      <h1 className="mt-4 flex flex-wrap items-center gap-2 text-title1">{name}<VerifiedBadge level={level} /></h1>
      <p className="mt-1 text-subhead text-text-secondary">{[line, org].filter(Boolean).join(" · ")}</p>
      {minor && <PrivateBadge className="mt-2" />}
      {bio && <p className="mt-3 max-w-xl whitespace-pre-line text-body text-text">{bio}</p>}
    </section>
  );
}

/** "Can help with" and "Looking for" as two rows of tags (the kit's wording for offers and needs). */
export function TagRows({ offers, needs }: { offers: ChipItem[]; needs: ChipItem[] }) {
  const row = (label: string, items: ChipItem[]) => items.length > 0 && (
    <div>
      <h2 className="mb-2 text-subhead font-medium text-text-secondary">{label}</h2>
      <ul className="flex flex-wrap gap-2" aria-label={label}>{items.map((c) => <li key={c.slug}><Tag>{c.name}</Tag></li>)}</ul>
    </div>
  );
  if (offers.length === 0 && needs.length === 0) return null;
  return <div className="mx-4 mt-6 flex flex-col gap-4">{row("Can help with", offers)}{row("Looking for", needs)}</div>;
}
