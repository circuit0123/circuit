"use client";

import { InviteCard } from "@circuit/ui/v5";
import { Skeleton } from "@circuit/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loadFailed, useTodayIntros } from "@/data";
import { todayCard } from "./introUi";

/**
 * Home's "Today's intros" (Home.dc.html): a snap-scrolling row of invite cards. The kit says "this week"; our drop is built every day at
 * 08:00 IST, so it says "Today's". Cards are today's suggestions and intros waiting for your answer; nothing is shown when there are none
 * (a feature that is off, or an under-18 account, simply has no section).
 */
export function IntroCarousel() {
  const router = useRouter();
  const t = useTodayIntros();
  if (t.isPending) return <section aria-label="Today's intros" className="mt-3 px-4"><Skeleton className="h-60" /></section>;
  if (t.isError && t.items.length === 0) return <section aria-label="Today's intros" className="mt-3 px-4"><p role="alert" className="text-body text-danger">{loadFailed("today's intros")}</p></section>;
  if (t.items.length === 0) return null;
  return (
    <section aria-label="Today's intros" className="enter mt-3">
      <div className="mx-4 flex items-baseline justify-between">
        <h2 className="text-title1">Today&apos;s intros</h2>
        <Link href="/intros" className="hit-44 text-callout text-text-secondary">See all</Link>
      </div>
      <ul className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4">
        {t.items.map((item) => {
          const c = todayCard(item);
          return (
            <li key={c.key} className="flex">
              <InviteCard href={c.href} onNavigate={() => router.push(c.href)} title={c.title} meta={c.meta} status={c.status} cover={c.cover} voucher={c.voucher} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
