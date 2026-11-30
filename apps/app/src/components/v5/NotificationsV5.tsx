"use client";

import { EmptyState, ErrorState, Skeleton } from "@circuit/ui";
import { Avatar, BackButton, Button, NavHeader } from "@circuit/ui/v5";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { agoLabel, loadFailed, useMarkAllRead, useMarkRead, useNotifications, type NotificationRow } from "@/data";
import { goBack } from "../jobs/JobScreen";

/**
 * Notifications under v5 (Notifications.dc.html): Today, then Earlier. A row is the person's photo, one sentence and how long ago; an unread
 * one has an accent dot, and a tap opens what it is about. The kit's two groups replace the per-day headings of the classic screen.
 */
export function NotificationsV5() {
  const router = useRouter();
  const list = useNotifications();
  const read = useMarkRead();
  const readAll = useMarkAllRead();
  const anyUnread = list.groups.some((g) => g.items.some((n) => n.unread));
  const empty = !list.isPending && !list.isError && list.groups.length === 0;
  const today = list.groups.find((g) => g.day === "Today")?.items ?? [];
  const earlier = list.groups.filter((g) => g.day !== "Today").flatMap((g) => g.items);
  const sections = [{ label: "Today", items: today }, { label: "Earlier", items: earlier }].filter((s) => s.items.length > 0);

  return (
    <div className="bg-bg text-text">
      <NavHeader
        leading={<BackButton to="Profile" href="/profile" onNavigate={() => goBack(router, "/profile")} />}
        trailing={anyUnread ? <Button variant="ghost" size="small" disabled={readAll.isPending} onClick={() => readAll.mutate()}>Mark all as read</Button> : undefined}
      />
      <h1 className="enter mx-4 mt-3 text-title1">Notifications</h1>
      {list.isPending && <RowsSkeleton />}
      {list.isError && <ErrorState className="px-4 pt-6" text={loadFailed("notifications")} onRetry={() => void list.refetch()} />}
      {empty && <EmptyState className="px-4 pt-8" text="Nothing new. We'll tell you when someone wants to meet you or replies." />}
      {sections.map((s) => (
        <section key={s.label} aria-label={s.label} className="mt-6">
          <h2 className="mx-4 mb-1 text-subhead font-medium text-text-secondary">{s.label}</h2>
          <ul>{s.items.map((n) => <li key={n.id}><Row n={n} onOpen={() => { if (n.unread) read.mutate(n.id); }} /></li>)}</ul>
        </section>
      ))}
      {list.hasMore && (
        <div className="mx-4 mb-8 mt-6"><Button variant="secondary" className="w-full" disabled={list.isLoadingMore} onClick={list.loadMore}>Show earlier</Button></div>
      )}
    </div>
  );
}

function Row({ n, onOpen }: { n: NotificationRow; onOpen: () => void }) {
  return (
    <Link href={n.href} onClick={onOpen} className="tap flex min-h-16 items-start gap-3 px-4 py-3">
      <Avatar id={n.actor?.id ?? `n${n.id}`} name={n.actor?.name ?? "Circuit"} src={n.actor?.photo ?? null} size={44} />
      <span className="min-w-0 flex-1">
        <span className={`block text-body leading-snug ${n.unread ? "font-semibold" : ""}`}>{n.text}</span>
        <span className="mt-0.5 block text-footnote text-text-tertiary">{agoLabel(n.at)}</span>
      </span>
      {n.unread && <span role="img" aria-label="Unread" className="mt-2 size-2.5 shrink-0 rounded-full bg-accent" />}
    </Link>
  );
}

function RowsSkeleton() {
  return (
    <div className="mt-6 flex flex-col gap-6 px-4" aria-hidden>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex gap-3"><Skeleton round className="size-11 shrink-0" /><div className="flex-1"><Skeleton className="h-4 w-4/5" /><Skeleton className="mt-2 h-3 w-16" /></div></div>
      ))}
    </div>
  );
}
