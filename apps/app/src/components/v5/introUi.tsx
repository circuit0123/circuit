"use client";

import { BannerArt, firstName, type Person } from "@circuit/ui";
import type { InviteStatus } from "@circuit/ui/v5";
import type { TodayItem } from "@/data";

/** Pieces shared by Home's "Today's intros" and the Intros tab, so a suggestion looks and reads the same in both. */

export const STATUS_TEXT: Record<InviteStatus, string> = { new: "New today", waiting: "Waiting", requested: "Requested", connected: "Connected" };

/** "Backend mentor · Chennai": what a card or row says about someone, from real fields only. */
export const metaOf = (p: Pick<Person, "headline" | "place">) => [p.headline, p.place].filter(Boolean).join(" · ");

/** The person's photo, else the circuit pattern (never a silhouette or big initials). Fills its parent. */
export function Cover({ id, name, src }: { id: number; name: string; src: string | null }) {
  return <BannerArt id={id} initial={name.trim().charAt(0)} src={src} />;
}

const IST = "Asia/Kolkata";

/** "tomorrow at 8:00 AM" for the next Daily Drop, in India time (it is built at 08:00 IST). */
export function nextBatchText(iso: string, now: Date = new Date()): string {
  const at = new Date(iso);
  const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: IST });
  const time = at.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: IST }).toUpperCase();
  const tomorrow = new Date(now.getTime() + 24 * 3600_000);
  if (day(at) === day(now)) return `today at ${time}`;
  if (day(at) === day(tomorrow)) return `tomorrow at ${time}`;
  return `${at.toLocaleDateString("en-IN", { weekday: "long", timeZone: IST })} at ${time}`;
}

export type TodayCard = {
  key: string;
  title: string;
  meta: string;
  status: InviteStatus;
  href: string;
  person: { id: number; name: string; photo: string | null };
  cover: React.ReactNode;
  /** A real mutual connection who vouches. Never made up. */
  voucher: { id: number; name: string; photo: string | null } | null;
};

/** One suggestion, or one intro waiting for my answer (answered in the Inbox until that screen is rebuilt), as card/row data. */
export function todayCard(item: TodayItem): TodayCard {
  if (item.kind === "drop") {
    const { card } = item;
    const p = card.person;
    return {
      key: `drop-${card.id}`,
      title: `Meet ${firstName(p.name)}`,
      meta: metaOf(p),
      status: item.status,
      href: `/intros/${card.id}`,
      person: { id: p.id, name: p.name, photo: p.photo ?? card.image?.src ?? null },
      cover: <Cover id={p.id} name={p.name} src={p.photo ?? card.image?.src ?? null} />,
      voucher: card.via ? { id: card.via.id, name: card.via.name, photo: card.via.photo } : null,
    };
  }
  const r = item.row;
  const who = r.requester;
  return {
    key: `waiting-${r.id}`,
    title: r.myRole === "broker" ? `${firstName(who.name)} wants to meet ${firstName(r.target.name)}` : `${firstName(who.name)} would like to meet you`,
    meta: "Waiting for your answer",
    status: "waiting",
    href: "/inbox",
    person: who,
    cover: <Cover id={who.id} name={who.name} src={who.photo} />,
    voucher: r.myRole === "target" && r.via ? r.via : null,
  };
}
