"use client";

import { firstName, useToast } from "@circuit/ui";
import { Avatar, Button, Tag } from "@circuit/ui/v5";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  introAnswerProblem, memberHref, useAcceptIntroAndSayHi, useConnectionRequests, useIntros, useRespondConnection, useRespondIntro,
  type IntroRow,
} from "@/data";

type Waiting =
  | { kind: "intro"; key: string; row: IntroRow }
  | { kind: "connect"; key: string; id: number; from: { id: number; name: string; photo: string | null; line: string }; note: string };

/** What needs an answer from the viewer: intros through them or for them, then people asking to connect. */
function useWaiting() {
  const requests = useConnectionRequests();
  const received = useIntros("received");
  const brokered = useIntros("brokered");
  const items: Waiting[] = [
    ...[...brokered.rows, ...received.rows].filter((i) => i.canRespond).map((row): Waiting => ({ kind: "intro", key: `intro-${row.id}`, row })),
    ...requests.rows.map((r): Waiting => ({ kind: "connect", key: `connect-${r.id}`, id: r.id, from: r.from, note: r.note })),
  ];
  return items;
}

/**
 * "Waiting for you" (Inbox.dc.html). One card at a time, so the screen keeps a single primary button: the first thing waiting, with
 * "1 of 3" and a Next button when there is more. Answering a card shows the next. `/inbox#intro-<id>` (from a Waiting row on the Intros tab)
 * shows that card and moves focus to it. Draws nothing when nothing is waiting.
 */
export function WaitingCards() {
  const items = useWaiting();
  const [at, setAt] = useState<string | null>(null);
  const [focus, setFocus] = useState(false);
  // The hash can change without a reload (the Inbox stays mounted in the pager), so read it when the list changes and on hashchange.
  const keys = items.map((i) => i.key).join(",");
  useEffect(() => {
    const read = () => {
      const want = window.location.hash.slice(1);
      if (want && keys.split(",").includes(want)) { setAt(want); setFocus(true); }
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [keys]);

  if (items.length === 0) return null;
  const index = Math.max(0, items.findIndex((i) => i.key === at));
  const item = items[index];
  const next = () => { setAt(items[(index + 1) % items.length].key); setFocus(false); };
  return (
    <section aria-label="Waiting for you" className="mx-4 mt-4">
      {items.length > 1 && (
        <div className="mb-2 flex items-center justify-between">
          <p className="text-subhead text-text-secondary">Waiting for you · {index + 1} of {items.length}</p>
          <Button variant="ghost" size="small" onClick={next}>Next</Button>
        </div>
      )}
      {item.kind === "intro" ? <IntroCard key={item.key} id={item.key} i={item.row} focus={focus} /> : <ConnectCard key={item.key} id={item.key} item={item} focus={focus} />}
    </section>
  );
}

const CARD = "rounded-lg border border-border bg-surface p-3 outline-none";

function useFocusOnMount(focus: boolean) {
  return (el: HTMLElement | null) => { if (el && focus) { el.scrollIntoView({ block: "nearest" }); el.focus(); } };
}

function Who({ person, line, tag }: { person: { id: number; name: string; photo: string | null }; line: React.ReactNode; tag?: string }) {
  const router = useRouter();
  const href = memberHref(person.id) ?? "/";
  return (
    <div className="flex items-center gap-3">
      <a href={href} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); router.push(href); }} className="tap duration-fast hit-44 relative flex shrink-0 items-center" aria-label={`${person.name}'s profile`}>
        <Avatar id={person.id} name={person.name} src={person.photo} size={32} />
      </a>
      <p className="min-w-0 flex-1 text-subhead text-text-secondary">{line}</p>
      {tag && <Tag tone="accent">{tag}</Tag>}
    </div>
  );
}

const strong = (t: string) => <strong className="font-semibold text-text">{t}</strong>;

function IntroCard({ id, i, focus }: { id: string; i: IntroRow; focus: boolean }) {
  const router = useRouter();
  const respond = useRespondIntro();
  const sayHi = useAcceptIntroAndSayHi();
  const toast = useToast();
  const ref = useFocusOnMount(focus);
  const asBroker = i.myRole === "broker";
  const busy = respond.isPending || sayHi.isPending;
  const decline = async () => {
    try { await respond.mutateAsync({ id: i.id, accept: false }); toast({ text: "Intro declined." }); }
    catch (e) { toast({ text: introAnswerProblem(e), tone: "error" }); }
  };
  const pass = async () => {
    try { await respond.mutateAsync({ id: i.id, accept: true }); toast({ text: "Passed it on." }); }
    catch (e) { toast({ text: introAnswerProblem(e), tone: "error" }); }
  };
  const hi = async () => {
    try { const to = await sayHi.run(i); toast({ text: "Intro accepted." }); router.push(to); }
    catch (e) { toast({ text: introAnswerProblem(e), tone: "error" }); }
  };
  return (
    <div ref={ref} id={id} tabIndex={-1} aria-label={asBroker ? `Intro through you from ${i.requester.name}` : `Intro for you from ${i.requester.name}`} className={CARD} data-testid="intro-request">
      <Who
        person={i.requester}
        tag="Intro"
        line={asBroker ? <>{strong(firstName(i.requester.name))} would like to meet {strong(firstName(i.target.name))}</> : <>{strong(firstName(i.requester.name))} would like to meet you{i.via ? <>, through {strong(firstName(i.via.name))}</> : null}</>}
      />
      {i.message && <p className="mt-2 text-body">“{i.message}”</p>}
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2">
        <Button variant="secondary" size="small" disabled={busy} onClick={decline}>Decline</Button>
        {asBroker
          ? <Button size="small" disabled={busy} onClick={pass}>Pass it on</Button>
          : <Button size="small" disabled={busy} onClick={hi}>Accept and say hi</Button>}
      </div>
    </div>
  );
}

function ConnectCard({ id, item, focus }: { id: string; item: Extract<Waiting, { kind: "connect" }>; focus: boolean }) {
  const respond = useRespondConnection();
  const toast = useToast();
  const ref = useFocusOnMount(focus);
  const { from } = item;
  // mutateAsync, not mutate's callbacks: the row is removed at once, so this card unmounts and those callbacks would be skipped.
  const answer = async (accept: boolean) => {
    try {
      await respond.mutateAsync({ id: item.id, accept });
      toast({ text: accept ? `You're now connected with ${firstName(from.name)}.` : "Request declined." });
    } catch { toast({ text: "Couldn't save that. Try again.", tone: "error" }); }
  };
  return (
    <div ref={ref} id={id} tabIndex={-1} aria-label={`Connection request from ${from.name}`} className={CARD} data-testid="connection-request">
      <Who person={from} tag="Connect" line={<>{strong(from.name)}<span className="block">{from.line}</span></>} />
      <p className="mt-2 text-body">{item.note ? `“${item.note}”` : `${firstName(from.name)} would like to connect.`}</p>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2">
        <Button variant="secondary" size="small" disabled={respond.isPending} onClick={() => answer(false)}>Decline</Button>
        <Button size="small" disabled={respond.isPending} onClick={() => answer(true)}>Accept</Button>
      </div>
    </div>
  );
}
