"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { DropCard, Person } from "@circuit/ui";
import { api, unwrap } from "./client";
import { useDailyDrop, useHome, type DailyDrop } from "./home";
import { IntroError, useIntroCapacity, useIntroPath, useIntros, type IntroFailure, type IntroRow } from "./intros";
import { useKey } from "./keys";
import { useProfile } from "./profile";

/** What the Intros tab and Home's "Today's intros" show: today's suggestions, then intros waiting for my answer. */
export type TodayItem =
  | { kind: "drop"; id: number; card: DropCard; status: "new" | "requested" }
  | { kind: "waiting"; id: number; row: IntroRow };

/**
 * Today's intros (v5). A suggestion I skipped is gone; one I asked for stays as "requested". Suggestions come only while the Daily Drop is
 * on and the member is an adult; intros waiting for my answer are core and always count. `newCount` is what the tab badge says.
 */
export function useTodayIntros() {
  const home = useHome();
  const drop = useDailyDrop(home.drop);
  const received = useIntros("received");
  const brokered = useIntros("brokered");
  const cards = home.drop ? (drop.data?.cards ?? []).filter((c) => c.answered !== "skip") : [];
  const waiting = [...received.rows, ...brokered.rows].filter((r) => r.canRespond);
  const items: TodayItem[] = [
    ...cards.map((card): TodayItem => ({ kind: "drop", id: card.id, card, status: card.answered === "intro" ? "requested" : "new" })),
    ...waiting.map((row): TodayItem => ({ kind: "waiting", id: row.id, row })),
  ];
  const newCount = cards.filter((c) => c.answered === null).length + waiting.length;
  return {
    items,
    newCount,
    nextDropAt: home.drop ? (drop.data?.nextDropAt ?? null) : null,
    dropOn: home.drop,
    minor: home.minor,
    isPending: (home.drop && drop.isPending) || received.isPending || brokered.isPending,
    isError: (home.drop && drop.isError) || received.isError || brokered.isError,
  };
}

/** The Intros tab badge: suggestions not answered yet plus intros waiting for me. */
export function useIntrosNew(): number {
  return useTodayIntros().newCount;
}

export type IntroListRow = { id: number; other: { id: number; name: string; photo: string | null }; line: string; tag: string; tone: "accent" | "neutral"; via: string | null;
  /** Accepted and asked by me: I can rate it 1–5, once. `rating` is what I gave. */
  canRate: boolean; rating: number | null };

const done = (r: IntroRow) => r.status === "accepted" || r.status === "completed";
const TAG: Record<string, string> = { pending: "Waiting", declined: "Declined", expired: "Expired", accepted: "Connected", completed: "Connected" };

/** Sent (my asks that aren't accepted yet) and Connected (accepted, asked by me or of me). Each row is about the other person. */
export function useIntroLists() {
  const sent = useIntros("sent");
  const received = useIntros("received");
  const row = (r: IntroRow, other: IntroRow["target"]): IntroListRow => ({ id: r.id, other, line: r.line, tag: TAG[r.status] ?? "Waiting", tone: done(r) ? "accent" : "neutral", via: r.via?.name ?? null, canRate: done(r) && r.myRole === "requester", rating: r.rating });
  return {
    sent: sent.rows.filter((r) => !done(r)).map((r) => row(r, r.target)),
    connected: [...sent.rows.filter(done).map((r) => row(r, r.target)), ...received.rows.filter(done).map((r) => row(r, r.requester))],
    isPending: sent.isPending || received.isPending,
    isError: sent.isError || received.isError,
  };
}

export type MeetPerson = { id: number; name: string; person: Person | null; card: DropCard | null; via: { id: number; name: string; role: string } | null };

/**
 * "Meet <person>" (v5 Intro detail). The reason and who introduces come from today's suggestion when this person is in it; a deep link to
 * someone who isn't falls back to their profile. `blocker` is why the Ask button is off, in the old sheet's priority: no path, then this
 * week's limit.
 */
export function useMeetPerson(id: number) {
  const drop = useDailyDrop();
  const card = drop.data?.cards.find((c) => c.id === id) ?? null;
  const profile = useProfile(id);
  const path = useIntroPath(id);
  const cap = useIntroCapacity(true);
  const pathFailure: IntroFailure | null = path.isError ? (path.error instanceof IntroError ? path.error.failure : "failed") : null;
  const c = cap.data;
  const capFailure: IntroFailure | null = c && !c.allowed ? "under_18" : c && c.left === 0 ? "weekly_limit" : null;
  const person: Person | null = card?.person ?? (profile.data ? { id: profile.data.id, name: profile.data.name, role: profile.data.role, headline: profile.data.line, place: "", level: profile.data.level, photo: profile.data.photo } : null);
  return {
    person,
    card,
    via: path.data?.via ?? null,
    blocker: pathFailure ?? capFailure,
    nextFreesAt: c?.nextFreesAt ?? null,
    left: c?.left ?? null,
    isPending: (drop.isPending && !card) || (!person && profile.isPending),
    notFound: !person && !drop.isPending && !profile.isPending,
    pathPending: path.isPending,
  };
}

/** Skips today's suggestion for this person and drops it from the cached drop, so Home and Intros stop showing it. */
export function useSkipToday() {
  const qc = useQueryClient();
  const { key } = useKey("drop");
  return useMutation({
    mutationFn: (id: number) => unwrap(api.POST("/api/drop/today/{member_id}/swipe", { params: { path: { member_id: id } }, body: { direction: "skip" } })),
    onSuccess: (_d, id) => qc.setQueryData<DailyDrop>(key, (old) => old && { ...old, cards: old.cards.map((c) => (c.id === id ? { ...c, answered: "skip" } : c)) }),
    onError: () => qc.invalidateQueries({ queryKey: key }),
  });
}
