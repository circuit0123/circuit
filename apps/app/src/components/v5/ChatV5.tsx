"use client";

import { ErrorState, Skeleton, firstName, useToast } from "@circuit/ui";
import { Avatar, BackButton, BottomBar, Button, CameraIcon, IconButton, IntroIcon, MoreIcon, SendIcon, Sheet, VouchIcon } from "@circuit/ui/v5";
import { notFound, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  conversationHref, imageProblem, loadFailed, useConversation, useDraftConversation, useFindConversation, type Bubble, type BubbleDay, type ConversationHead,
} from "@/data";
import { goBack } from "../jobs/JobScreen";

const REASONS = ["Spam or a scam", "Harassment or hate", "Pretending to be someone else", "Something else"] as const;
type SheetName = null | "menu" | "report" | "block";

/**
 * A conversation (Chat.dc.html), at /inbox/<id>: who you're talking to and how you met, the thread, and the composer. The one primary
 * control is Send; on a request someone sent you it is Accept. Report and block sit in the "…" menu, each behind a confirm sheet. The kit's
 * schedule button and meeting card are left out (no backend for them).
 */
export function ChatV5({ id }: { id: number }) {
  const router = useRouter();
  const c = useConversation(id);
  const toast = useToast();
  const [sheet, setSheet] = useState<SheetName>(null);
  if (!Number.isFinite(id) || c.notFound) notFound();
  const head = c.head;
  const first = head ? firstName(head.other.name) : "";
  useScrollToEnd(c.lastKey);

  const footer = !head ? null
    : head.request === "received" ? (
      <BottomBar note={`${first} isn't one of your connections. Accept to reply.`}>
        <div className="grid gap-2 pb-3">
          <Button disabled={c.accept.isPending} onClick={() => c.accept.mutate(undefined, { onError: () => toast({ text: "Couldn't accept. Try again.", tone: "error" }) })}>Accept</Button>
          {c.canDecline && (
            <Button
              variant="secondary"
              disabled={c.decline.isPending}
              onClick={() => c.decline.mutate(undefined, { onSuccess: () => { router.replace("/inbox"); toast({ text: "Request declined." }); }, onError: () => toast({ text: "Couldn't decline. Try again.", tone: "error" }) })}
            >
              Decline
            </Button>
          )}
        </div>
      </BottomBar>
    )
    : c.canSend ? <Composer first={first} onSend={(text, file) => c.send(text, file)} />
    : <BottomBar><p role="status" className="pb-3 text-subhead text-text-secondary">Waiting for {first} to accept. You can write more once they reply.</p></BottomBar>;

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-text">
      <ChatHeader
        back={<BackButton to="Inbox" href="/inbox" onNavigate={() => goBack(router, "/inbox")} />}
        person={head && { id: head.other.id, name: head.other.name }}
        photo={head?.other.photo ?? null}
        subtitle={head && <Subtitle head={head} />}
        menu={head && <IconButton label="Report or block" onClick={() => setSheet("menu")}><MoreIcon size={22} /></IconButton>}
      />
      <div className="flex flex-1 flex-col justify-end">
        {c.isPending && <ThreadSkeleton />}
        {c.isError && !c.notFound && <div className="mx-4"><ErrorState text={loadFailed("this conversation")} onRetry={c.refetch} /></div>}
        {head && (
          <>
            {c.hasOlder && <Button variant="ghost" size="small" className="mx-auto mt-3" disabled={c.isLoadingOlder} onClick={c.loadOlder}>Show earlier messages</Button>}
            {head.intro && <IntroPill head={head} />}
            <Thread days={c.days} other={first} onRetry={c.retry} />
          </>
        )}
      </div>
      {footer}
      <ChatSheets sheet={sheet} setSheet={setSheet} first={first} onReport={(reason) => c.report(reason)} onBlock={() => c.block.mutateAsync()} onBlocked={() => { router.replace("/inbox"); toast({ text: `Blocked ${first}.` }); }} />
    </div>
  );
}

/** A new conversation with someone (from "New message" or a Live wire "Reply"). The first send starts it, then the screen becomes it. */
export function DraftChatV5({ memberId }: { memberId: number }) {
  const router = useRouter();
  const existing = useFindConversation();
  const open = existing(memberId);
  useEffect(() => { if (open) router.replace(conversationHref(open)); }, [open, router]);
  const draft = useDraftConversation(memberId, (id) => router.replace(conversationHref(id)));
  const [last, setLast] = useState<{ text: string; file: File | null; preview: string | null } | null>(null);
  if (!Number.isFinite(memberId) || draft.isError) notFound();
  const p = draft.person;
  const send = (text: string, file: File | null) => {
    const item = { text: text.trim(), file, preview: file ? URL.createObjectURL(file) : null };
    setLast(item);
    draft.start.mutate({ text: item.text, file });
  };
  const bubble: Bubble | null = last && {
    key: "draft", mine: true, body: last.text, removed: false, state: draft.start.isError ? "failed" : "sending", tempId: "draft",
    image: last.preview ? { src: last.preview, width: 4, height: 3, alt: "Photo you're sending" } : null,
  };
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-text">
      <ChatHeader
        back={<BackButton to="Inbox" href="/inbox" onNavigate={() => goBack(router, "/inbox")} />}
        person={p && { id: p.id, name: p.name }}
        photo={p?.photo ?? null}
        subtitle={p?.line}
      />
      <div className="flex flex-1 flex-col justify-end">
        {draft.isPending && <ThreadSkeleton />}
        {p && !last && <p className="mx-4 mb-4 text-subhead text-text-secondary">Your first message starts the conversation. If you&apos;re not connected, it arrives as a request.</p>}
        {p && bubble && <Thread days={[{ day: "Today", items: [bubble] }]} other={firstName(p.name)} onRetry={() => last && draft.start.mutate({ text: last.text, file: last.file })} />}
      </div>
      {p && !last && <Composer first={firstName(p.name)} onSend={send} />}
    </div>
  );
}

function ChatHeader({ back, person, photo, subtitle, menu }: { back: React.ReactNode; person: { id: number; name: string } | null | undefined; photo: string | null; subtitle?: React.ReactNode; menu?: React.ReactNode }) {
  // Not NavHeader: it gives the left and right halves equal width, which would cut "Introduced by <name>" short.
  return (
    <header className="sticky top-0 z-10 flex min-h-14 items-center gap-2 border-b border-border bg-bg pl-2 pr-2 pt-[env(safe-area-inset-top)]">
      {back}
      {person && (
        <>
          <Avatar id={person.id} name={person.name} src={photo} size={36} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-headline">{person.name}</h1>
            {subtitle && <p className="flex items-center gap-1 truncate text-caption text-text-secondary">{subtitle}</p>}
          </div>
        </>
      )}
      {!person && <div className="flex-1" />}
      {menu}
    </header>
  );
}

/** Under the name: who passed the intro on, or the person's role and city. */
function Subtitle({ head }: { head: ConversationHead }) {
  const { intro } = head;
  if (intro?.via) return <><span className="text-accent"><VouchIcon size={12} /></span>Introduced by {intro.via.name}</>;
  if (intro) return <>Met through an intro</>;
  return <>{head.other.line}</>;
}

function IntroPill({ head }: { head: ConversationHead }) {
  const { intro } = head;
  if (!intro) return null;
  return (
    <p className="mx-auto mt-4 inline-flex h-7 items-center gap-1.5 rounded-full bg-surface px-3 text-caption text-text-secondary">
      <span className="text-accent"><IntroIcon size={14} /></span>
      {intro.via ? `${firstName(intro.via.name)} introduced you` : "You met through an intro"} · {intro.on}
    </p>
  );
}

function Thread({ days, other, onRetry }: { days: BubbleDay[]; other: string; onRetry: (tempId: string) => void }) {
  return (
    <div role="log" aria-label="Messages" aria-live="polite" className="mt-4 flex flex-col gap-2 px-4 pb-3">
      {days.map((d) => (
        <section key={d.day} aria-label={d.day} className="flex flex-col gap-2">
          <h2 className="my-2 self-center text-caption text-text-tertiary">{d.day}</h2>
          {d.items.map((b) => <BubbleView key={b.key} b={b} other={other} onRetry={onRetry} />)}
        </section>
      ))}
    </div>
  );
}

function BubbleView({ b, other, onRetry }: { b: Bubble; other: string; onRetry: (tempId: string) => void }) {
  const who = b.mine ? "You" : other;
  const dim = b.state !== "sent" ? "opacity-70" : "";
  return (
    <div className={`flex flex-col gap-1 ${b.mine ? "items-end" : "items-start"}`} data-mine={b.mine ? "" : undefined} data-state={b.state}>
      {b.image && (
        // eslint-disable-next-line @next/next/no-img-element -- signed Supabase Storage URLs (or a local preview while sending); next/image is not used in the app
        <img src={b.image.src} alt={b.image.alt} width={b.image.width} height={b.image.height} className={`h-auto w-3/4 max-w-72 rounded-lg bg-surface-raised object-cover ${dim}`} style={{ aspectRatio: `${b.image.width} / ${b.image.height}` }} />
      )}
      {b.removed && <p className="rounded-lg border border-border px-3.5 py-2 text-subhead text-text-tertiary">Message removed</p>}
      {b.body && (
        <p data-bubble className={`max-w-[78%] whitespace-pre-wrap break-words rounded-lg px-3.5 py-2.5 text-body ${b.mine ? "rounded-br-sm bg-accent text-on-accent" : "rounded-bl-sm bg-surface-raised text-text"} ${dim}`}>
          <span className="sr-only">{who}: </span>{b.body}
        </p>
      )}
      {b.state === "sending" && <span className="text-caption text-text-tertiary">Sending</span>}
      {b.state === "failed" && b.tempId && (
        <button type="button" onClick={() => onRetry(b.tempId!)} className="tap duration-fast hit-44 text-subhead font-semibold text-danger">Not sent. Retry</button>
      )}
    </div>
  );
}

function Composer({ first, onSend }: { first: string; onSend: (text: string, file: File | null) => void }) {
  const [text, setText] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text, null);
    setText("");
  };
  return (
    <BottomBar>
      <form onSubmit={submit} className="flex items-center gap-2 pb-3" aria-label="Write a message">
        <IconButton label="Share an image" onClick={() => file.current?.click()}><CameraIcon size={22} /></IconButton>
        <input
          ref={file}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            const problem = imageProblem(f);
            if (problem) { toast({ text: problem === "size" ? "That image is over 5 MB. Choose a smaller one." : "Send a JPEG, PNG or WebP image.", tone: "error" }); return; }
            onSend(text, f);
            setText("");
          }}
        />
        <label className="min-w-0 flex-1">
          <span className="sr-only">Message {first}</span>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Message" autoComplete="off" className="h-11 w-full rounded-full border border-border bg-surface px-4 text-body text-text outline-none placeholder:text-text-tertiary" />
        </label>
        <button type="submit" aria-label="Send" disabled={!text.trim()} className="tap duration-fast hit-44 flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent disabled:bg-surface disabled:text-text-tertiary">
          <SendIcon size={22} />
        </button>
      </form>
    </BottomBar>
  );
}

function ChatSheets({ sheet, setSheet, first, onReport, onBlock, onBlocked }: {
  sheet: SheetName;
  setSheet: (s: SheetName) => void;
  first: string;
  onReport: (reason: string) => Promise<unknown>;
  onBlock: () => Promise<unknown>;
  onBlocked: () => void;
}) {
  const toast = useToast();
  const [reason, setReason] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const close = () => { setSheet(null); setReason(null); };
  return (
    <>
      <Sheet open={sheet === "menu"} onClose={close} title={first}>
        <div className="grid gap-2 pb-3 pt-3">
          <Button variant="secondary" onClick={() => setSheet("report")}>Report {first}</Button>
          <Button variant="secondary" className="text-danger" onClick={() => setSheet("block")}>Block {first}</Button>
        </div>
      </Sheet>

      <Sheet open={sheet === "report"} onClose={close} title={`Report ${first}?`}>
        <p className="mt-3 text-body text-text-secondary">We&apos;ll look at this conversation within a day.</p>
        <div role="radiogroup" aria-label="What's wrong?" className="mt-3 flex flex-col">
          {REASONS.map((r) => (
            <button key={r} type="button" role="radio" aria-checked={reason === r} onClick={() => setReason(r)} className="tap duration-fast flex min-h-13 items-center justify-between border-b border-border text-left text-body">
              {r}
              <span aria-hidden className={`size-5 rounded-full border-2 ${reason === r ? "border-accent bg-accent" : "border-text-tertiary"}`} />
            </button>
          ))}
        </div>
        <div className="pb-3 pt-4">
          <Button
            className="w-full"
            disabled={!reason || busy}
            onClick={async () => {
              if (!reason) return;
              setBusy(true);
              try { await onReport(reason); close(); toast({ text: "Thanks. We'll look at this within a day." }); }
              catch { toast({ text: "Couldn't send that. Try again.", tone: "error" }); }
              finally { setBusy(false); }
            }}
          >
            Send report
          </Button>
        </div>
      </Sheet>

      <Sheet open={sheet === "block"} onClose={close} title={`Block ${first}?`}>
        <p className="mt-3 text-body text-text-secondary">This conversation closes, and you won&apos;t see each other&apos;s messages, posts or intro requests any more.</p>
        <div className="grid gap-2 pb-3 pt-4">
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try { await onBlock(); close(); onBlocked(); }
              catch { toast({ text: "Couldn't block. Try again.", tone: "error" }); }
              finally { setBusy(false); }
            }}
          >
            Block {first}
          </Button>
          <Button variant="secondary" onClick={close}>Cancel</Button>
        </div>
      </Sheet>
    </>
  );
}

/** Keeps the newest message in view: on open, on each new message and when you send. */
function useScrollToEnd(lastKey: string | null) {
  useEffect(() => {
    if (!lastKey) return;
    requestAnimationFrame(() => window.scrollTo({ top: document.documentElement.scrollHeight }));
  }, [lastKey]);
}

function ThreadSkeleton() {
  return (
    <div className="mx-4 flex flex-col gap-3 pt-4" aria-hidden>
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-10 w-1/2 self-end" />
      <Skeleton className="h-10 w-3/5" />
    </div>
  );
}
