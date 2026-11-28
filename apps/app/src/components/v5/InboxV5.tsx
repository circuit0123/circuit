"use client";

import { EmptyState, ErrorState, Skeleton } from "@circuit/ui";
import { Avatar, IconButton, MailIcon, Row, Sheet, SegmentedControl, GroupedList } from "@circuit/ui/v5";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { conversationHref, loadFailed, newMessageHref, useConnections, useFindConversation, useInbox, useInboxUnread, type Folder, type InboxRow } from "@/data";
import { HomeHeader } from "./HomeHeader";
import { WaitingCards } from "./WaitingCards";

/**
 * The Inbox tab (Inbox.dc.html): the title and a New message button, what is waiting for your answer (one card), then conversations.
 * Chats are your connections; Requests are first messages from people you're not connected to and wait until you accept (F17; the kit has no
 * such folder). Under-18s get no Requests. Unread conversations are semibold with an accent dot. The kit's "Later" on an intro card, the
 * schedule button and the meeting card are left out: there is no backend for them.
 */
export function InboxV5() {
  const [folder, setFolder] = useState<Folder>("chats");
  const [composing, setComposing] = useState(false);
  const chats = useInbox("chats");
  const requests = useInbox("requests");
  const unread = useInboxUnread();
  const shown = folder === "requests" && requests.allowed ? requests : chats;
  const current: Folder = shown === requests ? "requests" : "chats";
  const empty = !shown.isPending && !shown.isError && shown.rows.length === 0;
  const folders = [
    { id: "chats", label: unread.chats > 0 ? `Chats · ${unread.chats}` : "Chats" },
    ...(requests.allowed ? [{ id: "requests", label: unread.requests > 0 ? `Requests · ${unread.requests}` : "Requests" }] : []),
  ];
  return (
    <div className="bg-bg text-text">
      <HomeHeader />
      <div className="enter mx-4 mt-3 flex items-center justify-between gap-3">
        <h1 className="text-title1">Inbox</h1>
        <IconButton label="New message" onClick={() => setComposing(true)}><MailIcon size={22} /></IconButton>
      </div>
      <WaitingCards />
      {folders.length > 1 && <SegmentedControl label="Inbox folders" items={folders} value={current} onChange={(id) => setFolder(id as Folder)} controls={() => "inbox-panel"} className="mx-4 mt-4" />}
      <section id="inbox-panel" role={folders.length > 1 ? "tabpanel" : undefined} aria-label="Conversations" className="mt-2">
        {shown.isPending && <RowsSkeleton />}
        {shown.isError && <div className="mx-4"><ErrorState text={loadFailed("your messages")} onRetry={() => shown.refetch()} /></div>}
        {empty && (
          <div className="mx-4">
            <EmptyState text={current === "requests" ? "When someone you're not connected to writes to you, it waits here until you accept." : "No chats yet. When you connect with someone, your conversation shows up here."} />
          </div>
        )}
        {shown.rows.length > 0 && <ul aria-label={current === "requests" ? "Requests" : "Chats"}>{shown.rows.map((r) => <li key={r.id}><ConversationRow r={r} /></li>)}</ul>}
      </section>
      <NewMessageSheet open={composing} onClose={() => setComposing(false)} />
    </div>
  );
}

function ConversationRow({ r }: { r: InboxRow }) {
  const router = useRouter();
  const href = conversationHref(r.id);
  return (
    <a
      href={href}
      onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); router.push(href); }}
      className="tap duration-fast flex min-h-16 items-center gap-3 px-4 py-3 text-text"
      data-unread={r.unread ? "" : undefined}
    >
      <Avatar id={r.other.id} name={r.other.name} src={r.other.photo} size={48} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={r.unread ? "min-w-0 truncate text-headline" : "min-w-0 truncate text-headline font-medium"}>{r.other.name}</span>
          <span className="shrink-0 text-subhead text-text-secondary">{r.time}</span>
        </span>
        <span className="flex items-center justify-between gap-2">
          <span className={r.unread ? "min-w-0 truncate text-subhead text-text" : "min-w-0 truncate text-subhead text-text-secondary"}>
            {r.waiting ? `${r.preview} · Waiting for them to accept` : r.preview}
          </span>
          {r.unread && <><span aria-hidden className="size-2.5 shrink-0 rounded-full bg-accent" /><span className="sr-only">Unread</span></>}
        </span>
      </span>
    </a>
  );
}

function NewMessageSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const people = useConnections(open);
  const existing = useFindConversation();
  const go = (memberId: number) => {
    const id = existing(memberId);
    onClose();
    router.push(id ? conversationHref(id) : newMessageHref(memberId));
  };
  return (
    <Sheet open={open} onClose={onClose} title="New message">
      {people.isPending && <RowsSkeleton />}
      {people.isError && <p role="alert" className="text-body text-text-secondary">{loadFailed("your connections")}</p>}
      {people.data?.length === 0 && <p className="text-body text-text-secondary">You can message your connections here. Connect with someone first, from Discover or their profile.</p>}
      {!!people.data?.length && (
        <GroupedList flush header="Your connections">
          {people.data.map((p) => <Row key={p.id} onClick={() => go(p.id)} leading={<Avatar id={p.id} name={p.name} src={p.photo} size={44} />} title={p.name} subtitle={p.line} />)}
        </GroupedList>
      )}
    </Sheet>
  );
}

function RowsSkeleton() {
  return (
    <div className="flex flex-col gap-5 px-4 pt-3" aria-hidden>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3"><Skeleton round className="size-12 shrink-0" /><div className="flex-1"><Skeleton className="h-4 w-1/2" /><Skeleton className="mt-2 h-3 w-4/5" /></div></div>
      ))}
    </div>
  );
}
