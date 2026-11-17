"use client";

import { AvatarStack, BackButton, BottomBar, Button, CalendarIcon, CircuitTile, NavHeader, PinIcon } from "@circuit/ui/v5";
import { Skeleton } from "@circuit/ui";
import { notFound, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { UI_V2_MODE, useUiV2 } from "@/lib/uiV2";
import { useEvent } from "@/data";
import { goBack } from "../jobs/JobScreen";

const TZ = "Asia/Kolkata";
const part = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: TZ, ...o }).format(d);

const list = (names: string[]) => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

/**
 * Event (Event.dc.html), at /events/<id>. Events are Stage 4g and have no backend, so the screen is built against mock data and exists
 * only in mock mode with v5 on; everywhere else it is the normal 404 screen. The address stays hidden until the host approves.
 */
export function EventRoute({ id }: { id: number }) {
  const v5 = useUiV2();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []); // eslint-disable-line react-hooks/set-state-in-effect
  if (UI_V2_MODE === "off" || (mounted && !v5)) notFound();
  return v5 ? <EventScreen id={id} /> : null;
}

function EventScreen({ id }: { id: number }) {
  const router = useRouter();
  const e = useEvent(id);
  if (e.notFound) notFound();
  const ev = e.data;
  const back = <BackButton to="Home" href="/" onNavigate={() => goBack(router, "/")} />;
  if (!ev) return <div className="bg-bg text-text"><NavHeader leading={back} /><div className="mx-4 mt-3"><Skeleton className="h-48" /></div></div>;

  const start = new Date(ev.startsAt);
  const end = new Date(ev.endsAt);
  const names = ev.going.map((g) => g.name);
  const more = ev.goingCount - names.length;
  const goingText = `${list(more > 0 ? [...names, `${more} more`] : names)} ${ev.goingCount === 1 ? "is" : "are"} going`;

  return (
    <div className="bg-bg text-text">
      <NavHeader leading={back} />
      <div className="enter px-4 pb-6">
        <h1 className="mt-2 text-title1">{ev.title}</h1>
        <p className="mt-2 flex items-center gap-2 text-footnote text-text-secondary">
          {ev.host.isCircuit && <CircuitTile size={24} />}
          <span>Hosted by <span className="font-medium text-text">{ev.host.name}</span></span>
        </p>

        <div className="mt-4 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span aria-hidden className="flex size-11 shrink-0 flex-col overflow-hidden rounded-tile border border-border">
              <span className="bg-white/8 text-center text-caption uppercase text-text-secondary">{part(start, { month: "short" })}</span>
              <span className="flex flex-1 items-center justify-center text-callout font-semibold">{part(start, { day: "numeric" })}</span>
            </span>
            <div>
              <p className="text-callout font-semibold">{part(start, { weekday: "long", day: "numeric", month: "long" })}</p>
              <p className="text-subhead text-text-secondary">{part(start, { hour: "numeric", minute: "2-digit" })} – {part(end, { hour: "numeric", minute: "2-digit" })}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-tile border border-border"><PinIcon size={20} /></span>
            <div>
              <p className="text-callout font-semibold">{ev.city}</p>
              <p className="text-subhead text-text-secondary">{ev.venue}</p>
            </div>
          </div>
        </div>

        {ev.going.length > 0 && (
          <section aria-label="Going" className="mt-4 flex items-center gap-3 rounded-lg border border-border bg-surface p-3">
            <AvatarStack people={ev.going} size={28} label={names.join(", ")} />
            <span className="text-subhead">{goingText}</span>
          </section>
        )}

        <section className="mt-4">
          <h2 className="text-subhead font-medium text-text-secondary">About</h2>
          <p className="mt-1 text-body">{ev.about}</p>
        </section>
      </div>
      <BottomBar note={ev.requested ? "The host will approve you, then share the address." : undefined}>
        {ev.requested
          ? <Button variant="secondary" className="w-full" onClick={e.withdraw}>Requested · tap to withdraw</Button>
          : <Button className="w-full" icon={<CalendarIcon size={20} />} onClick={e.request}>Request to join</Button>}
      </BottomBar>
    </div>
  );
}
