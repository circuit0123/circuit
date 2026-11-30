"use client";

import { Bell, Plus } from "lucide-react";
import { Logo, TabBar, TabPager, cx, memberTabs, useToast, type PagerTab, type TabItem } from "@circuit/ui";
import { useMotionValue } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { composeHref, useFeatures, useInboxDot, useMe, useNotificationNudges, useUnreadCount } from "@/data";
import { useDesktop } from "@/hooks/useDesktop";
import { useUiV2 } from "@/lib/uiV2";
import { Intros } from "./v5/Intros";
import { TabBarV5 } from "./v5/TabBarV5";
import { V5_TABS } from "./v5/tabs";
import { Circuits } from "./circuits/Circuits";
import { Discover } from "./discover/Discover";
import { Home } from "./home/Home";
import { HomeRail } from "./home/Rail";
import { Inbox } from "./inbox/Inbox";
import { Profile } from "./profile/Profile";

/** The screen behind each tab id. Circuits is only in the bar while its flag is on (the features hook decides). */
const NODES: Record<string, React.ReactNode> = {
  home: <Home />,
  intros: <Intros />, // v5 only
  discover: <Discover />,
  circuits: <Circuits />,
  inbox: <Inbox />,
  profile: <Profile />,
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const features = useFeatures();
  const toast = useToast();
  const me = useMe().data;
  const unread = useUnreadCount().data ?? 0;
  const inboxDot = useInboxDot();
  useNotificationNudges();
  const desktop = useDesktop();
  const v2 = useUiV2();
  const path = usePathname();
  const router = useRouter();

  // Bar order and labels come from the shared preset. `features.on` is false for anything the server has off or the app has no screens for.
  // v5 has four tabs; Profile (Home header) and Circuits (a row on Profile) are pushed screens, but the desktop rail still lists them.
  const classic = memberTabs({ circuits: features.on("circuits"), inboxDot });
  const tabs: TabItem[] = v2 ? V5_TABS.map((t) => ({ id: t.id, label: t.label, href: t.href, icon: <t.Icon size={24} />, dot: t.id === "inbox" ? inboxDot : undefined })) : classic;
  const railTabs = v2 ? [...tabs, ...classic.filter((t) => t.id === "circuits" || t.id === "profile")] : tabs;
  const fromPath = tabs.find((t) => t.href === path)?.id ?? null;
  const [picked, setPicked] = useState<string | null>(fromPath);
  useEffect(() => { setPicked(fromPath); }, [fromPath]); // eslint-disable-line react-hooks/set-state-in-effect
  const active = fromPath === null ? null : picked;
  const railActive = v2 && (path === "/profile" || path === "/circuits") ? path.slice(1) : active;
  const progress = useMotionValue(Math.max(0, tabs.findIndex((t) => t.id === active)));

  const select = (id: string) => {
    const d = railTabs.find((x) => x.id === id);
    if (!d) return;
    if (id === active) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setPicked(id);
    router.push(d.href, { scroll: false });
  };

  const panes: PagerTab[] = tabs.map((t) => ({ id: t.id, node: NODES[t.id] }));
  const pushed = active === null;

  return (
    <div id="app-root" className="min-h-dvh">
      {/* Desktop left rail (Desktop.dc.html): the logo, the same destinations as the bar, then the one create button. */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col gap-1 border-r border-separator px-6 py-8 lg:flex" style={{ top: "var(--dev-bar, 0px)" }}>
        <Link href="/" aria-label="Circuit, Home" onClick={(e) => { e.preventDefault(); select("home"); }} className="mx-3 mb-8 flex items-center"><Logo kind="lockup" height={32} /></Link>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {railTabs.map((t) => (
            <Link
              key={t.id}
              href={t.href}
              scroll={false}
              onClick={(e) => { e.preventDefault(); select(t.id); }}
              aria-current={t.id === railActive ? "page" : undefined}
              className={cx("flex h-12 items-center gap-4 rounded-control px-3 t-body", t.id === railActive ? "bg-surface font-semibold text-text" : "text-text-muted")}
            >
              <span className="relative flex">{t.icon}{t.dot && <span className="absolute -right-0.5 top-0 h-2 w-2 rounded-full bg-live ring-2 ring-bg" aria-hidden />}</span>
              {t.label}
              {t.dot && <span className="sr-only">, unread messages</span>}
            </Link>
          ))}
        </nav>
        {features.on("pulse") && (
          <button type="button" onClick={() => (composeHref ? router.push(composeHref) : toast({ text: "The build log composer is coming next." }))} className="mt-6 flex h-11 items-center justify-center gap-2 rounded-control bg-surface-2 t-body font-medium active:scale-[0.97]">
            <Plus size={20} strokeWidth={1.8} aria-hidden />New build log
          </button>
        )}
        <Link href="/notifications" aria-label={unread > 0 ? `Notifications, ${unread > 9 ? "9+" : unread} unread` : "Notifications"} className={cx("mt-auto flex h-12 items-center gap-4 rounded-control px-3 t-body", path === "/notifications" ? "bg-surface font-semibold text-text" : "text-text-muted")}>
          <span className="relative flex"><Bell size={24} strokeWidth={1.75} aria-hidden />{unread > 0 && <span className="absolute -right-0.5 top-0 h-2 w-2 rounded-full bg-live ring-2 ring-bg" aria-hidden />}</span>
          Notifications
        </Link>
      </aside>

      <div className="lg:pl-60">
        <div className="mx-auto flex w-full max-w-[1092px] justify-center lg:gap-14 lg:px-12">
          <main data-page-behind className={cx("w-full min-w-0 overflow-x-clip pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] lg:max-w-[600px] lg:p-0 lg:pb-12", v2 && pushed ? "pb-[env(safe-area-inset-bottom)]" : "pb-[calc(88px+env(safe-area-inset-bottom))]")}>
            <TabPager className={pushed ? undefined : "min-h-dvh overflow-x-clip"} tabs={panes} value={active} progress={progress} swipe={!!me?.appearance.swipeTabs && !desktop && !pushed} onSwipe={(id) => select(id)} />
            {pushed && children}
          </main>
          {!pushed && desktop && active === "home" && !v2 && <HomeRail />}
        </div>
      </div>

      {!pushed && (v2
        ? <TabBarV5 active={active} onSelect={select} />
        : <TabBar tabs={tabs} active={active} progress={progress} onSelect={select} />)}
    </div>
  );
}
