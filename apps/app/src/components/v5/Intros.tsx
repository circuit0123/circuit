"use client";

import { Avatar, GroupedList, Row, SegmentedControl, Tag } from "@circuit/ui/v5";
import { EmptyState, Skeleton, firstName } from "@circuit/ui";
import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { loadFailed, useIntroLists, useTodayIntros, type IntroListRow, type TodayItem } from "@/data";
import { HomeHeader } from "./HomeHeader";
import { STATUS_TEXT, nextBatchText, todayCard } from "./introUi";
import { RateIntro } from "./RateIntro";

type Segment = "today" | "sent" | "connected";
const SEGMENTS: { id: Segment; label: string }[] = [{ id: "today", label: "Today" }, { id: "sent", label: "Sent" }, { id: "connected", label: "Connected" }];

/**
 * The Intros tab (Intros.dc.html): Today (suggestions and intros waiting for you), Sent (what you asked for) and Connected (accepted).
 * "Make an intro" from the kit is left out: introducing two other people isn't a feature yet (F5).
 */
export function Intros() {
  const [seg, setSeg] = useState<Segment>("today");
  const today = useTodayIntros();
  const lists = useIntroLists();

  const subtitle = today.minor
    ? "Introductions aren't available on accounts under 18."
    : [today.newCount > 0 ? `${today.newCount} new` : null, today.dropOn && today.nextDropAt ? `next batch ${nextBatchText(today.nextDropAt)}` : null].filter(Boolean).join(" · ") || "Nothing new right now.";

  return (
    <div className="bg-bg text-text">
      <HomeHeader />
      <h1 className="enter mx-4 mt-3 text-title1">Intros</h1>
      <p className="mx-4 mt-1 text-subhead text-text-secondary">{subtitle}</p>
      {!today.minor && (
        <>
          <SegmentedControl label="Intro status" items={SEGMENTS} value={seg} onChange={(id) => setSeg(id as Segment)} controls={() => "intros-panel"} className="mx-4 mt-4" />
          <div id="intros-panel" role="tabpanel" aria-label={`${SEGMENTS.find((s) => s.id === seg)!.label} intros`} className="mt-4">
            {seg === "today" && <TodayList items={today.items} pending={today.isPending} error={today.isError} next={today.dropOn ? today.nextDropAt : null} />}
            {seg === "sent" && <PeopleList rows={lists.sent} pending={lists.isPending} error={lists.isError} empty="Introductions you ask for show up here." />}
            {seg === "connected" && <PeopleList rows={lists.connected} pending={lists.isPending} error={lists.isError} empty="People you meet through an intro show up here." />}
          </div>
        </>
      )}
    </div>
  );
}

function TodayList({ items, pending, error, next }: { items: TodayItem[]; pending: boolean; error: boolean; next: string | null }) {
  const router = useRouter();
  if (pending) return <div className="mx-4"><Skeleton className="h-16" /></div>;
  if (error && items.length === 0) return <p role="alert" className="mx-4 text-body text-danger">{loadFailed("your intros")}</p>;
  if (items.length === 0) return <div className="mx-4"><EmptyState text={next ? `No new introductions today. The next batch comes ${nextBatchText(next)}.` : "No introductions waiting for you."} /></div>;
  return (
    <GroupedList>
      {items.map((item) => {
        const c = todayCard(item);
        return (
          <Row
            key={c.key}
            href={c.href}
            onNavigate={() => router.push(c.href)}
            leading={<Avatar id={c.person.id} name={c.person.name} src={c.person.photo} size={44} />}
            title={c.title}
            subtitle={[c.voucher ? `${firstName(c.voucher.name)} vouches` : null, c.meta].filter(Boolean).join(" · ")}
            trailing={<Tag tone={c.status === "new" ? "accent" : "neutral"}>{STATUS_TEXT[c.status]}</Tag>}
          />
        );
      })}
    </GroupedList>
  );
}

function PeopleList({ rows, pending, error, empty }: { rows: IntroListRow[]; pending: boolean; error: boolean; empty: string }) {
  const router = useRouter();
  if (pending) return <div className="mx-4"><Skeleton className="h-16" /></div>;
  if (error && rows.length === 0) return <p role="alert" className="mx-4 text-body text-danger">{loadFailed("your intros")}</p>;
  if (rows.length === 0) return <div className="mx-4"><EmptyState text={empty} /></div>;
  return (
    <GroupedList>
      {rows.map((r) => (
        <Fragment key={r.id}>
          <Row
            href={`/members/${r.other.id}`}
            onNavigate={() => router.push(`/members/${r.other.id}`)}
            leading={<Avatar id={r.other.id} name={r.other.name} src={r.other.photo} size={44} />}
            title={r.other.name}
            subtitle={r.line}
            trailing={<Tag tone={r.tone}>{r.tag}</Tag>}
          />
          {r.canRate && <li><RateIntro id={r.id} name={firstName(r.other.name)} rating={r.rating} /></li>}
        </Fragment>
      ))}
    </GroupedList>
  );
}
