"use client";

import { Button, ErrorState, GroupedList, ListRow, PushScreen, Skeleton } from "@circuit/ui";
import { Avatar, BackButton, BottomBar, Button as ButtonV5, GroupedList as ListV5, NavHeader, Row, RowChevron, Stepper, Switch } from "@circuit/ui/v5";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_VERSION } from "@/lib/env";
import { useUiV2 } from "@/lib/uiV2";
import { INTRO_SLOTS_MAX, loadFailed, settingsHref, useIntroLimit, useMe, useSettings, useSignOut } from "@/data";
import { goBack } from "../jobs/JobScreen";
import { ROW_INSET } from "../sheets";
import { WorkEmailSheet } from "./WorkEmailSheet";

/** A settings sub-screen: pushed, with a Large title and Back to where it came from (Settings.dc.html, Appearance.dc.html). */
export function SettingsScreen({ title, backLabel = "Settings", back = settingsHref(), footer, children }: { title: string; backLabel?: string; back?: string; footer?: React.ReactNode; children: React.ReactNode }) {
  const router = useRouter();
  const v5 = useUiV2();
  if (v5) {
    // v5: the kit's nav header with Back, a Title 1, then the groups. A screen's one primary action (Edit profile's Save) sits in the bottom bar.
    return (
      <div className="bg-bg text-text">
        <NavHeader leading={<BackButton to={backLabel} href={back} onNavigate={() => goBack(router, back)} />} />
        <h1 className="enter mx-4 mt-3 text-title1">{title}</h1>
        <div className="flex flex-col gap-7 pb-8 pt-5">{children}</div>
        {footer && <BottomBar>{footer}</BottomBar>}
      </div>
    );
  }
  return (
    <PushScreen title={title} largeTitle backLabel={backLabel} onBack={() => goBack(router, back)} footer={footer} bleed>
      <div className="flex flex-col gap-7 pt-3">{children}</div>
    </PushScreen>
  );
}

/**
 * Settings (Settings.dc.html): Account, Appearance, Your data, Help, and Sign out, with the values each screen holds right on its row.
 * Everything comes from one call (GET /api/me/settings). Settings are core: never behind a flag.
 */
export function SettingsHome() {
  return useUiV2() ? <SettingsHomeV5 /> : <SettingsHomeClassic />;
}

const Val = ({ children }: { children: React.ReactNode }) => <span className="flex items-center gap-1 text-body text-text-secondary">{children}<RowChevron /></span>;

/**
 * Settings under v5 (Settings.dc.html): your card, Introductions (Allow intro requests and Max requests per week, both the one number
 * `open_intro_slots`), Privacy, Account. Left out of the kit's drawing: "Daily introductions" (no setting behind it) and "Show me on the
 * map" (members aren't on the map). Under 18 there are no intros to limit, so those rows give way to one line.
 */
function SettingsHomeV5() {
  const router = useRouter();
  const s = useSettings();
  const me = useMe().data;
  const limit = useIntroLimit();
  const [verify, setVerify] = useState(false);
  const out = useSignOut();
  const v = s.summary;
  const go = (href: string) => ({ href, onNavigate: () => router.push(href) });
  const level = me?.level ?? v?.level ?? 1;
  return (
    <SettingsScreen title="Settings" backLabel="Profile" back="/profile">
      {s.isError && !v && <ErrorState className="px-4" text={loadFailed("your settings")} onRetry={() => void s.refetch()} />}
      {!v && !s.isError && <div className="flex flex-col gap-7 px-4" aria-label="Loading settings"><Skeleton className="h-20" /><Skeleton className="h-32" /><Skeleton className="h-40" /></div>}
      {v && (
        <>
          <ListV5>
            <Row {...go(settingsHref("profile"))} leading={<Avatar id={me?.id ?? 0} name={v.name} src={me?.photo ?? null} size={48} />} title={v.name} subtitle="Edit profile, offers and needs" trailing={<RowChevron />} />
          </ListV5>
          {v.minor ? (
            <p className="mx-4 text-subhead text-text-secondary">Because you&apos;re under 18, you don&apos;t get intro requests from people you don&apos;t know.</p>
          ) : (
            <ListV5 header="Introductions">
              <Row title="Allow intro requests" subtitle="People you know can introduce you" trailing={<Switch label="Allow intro requests" checked={limit.on} disabled={!limit.loaded} onChange={limit.setOn} />} />
              {limit.on && <Row title="Max requests per week" subtitle="Protects your time. Founders often pick 2–3" trailing={<Stepper label="Max requests per week" value={limit.perWeek} min={1} max={INTRO_SLOTS_MAX} onChange={limit.setPerWeek} />} />}
            </ListV5>
          )}
          {limit.problem && <p role="alert" className="-mt-4 mx-4 text-subhead text-danger">{limit.problem}</p>}
          <ListV5 header="Privacy">
            <Row {...go(settingsHref("privacy"))} title="Private profile" subtitle="Who can see you" trailing={<Val>{v.privacy}</Val>} />
            <Row {...go(settingsHref("notifications"))} title="Notifications" trailing={<Val>{v.notifications}</Val>} />
            <Row {...go(settingsHref("blocked"))} title="Blocked people" trailing={<Val>{v.blocked ? String(v.blocked) : "None"}</Val>} />
            {level >= 2
              ? <Row title="Verification" trailing={<span className="text-body text-text-secondary">Level {level}</span>} />
              : <Row title="Verification" subtitle="Verify your work email" onClick={() => setVerify(true)} trailing={<Val>Level 1</Val>} />}
          </ListV5>
          <ListV5 header="Account">
            <Row {...go(settingsHref("export"))} title="Export my data" trailing={<RowChevron />} />
            <Row {...go(settingsHref("help"))} title="Help and FAQ" trailing={<RowChevron />} />
            <Row {...go(`${settingsHref("help")}#contact`)} title="Contact support" trailing={<RowChevron />} />
            <Row {...go(settingsHref("legal/privacy"))} title="Privacy policy" trailing={<RowChevron />} />
            <Row {...go(settingsHref("legal/terms"))} title="Terms" trailing={<RowChevron />} />
            <Row {...go(settingsHref("legal/guidelines"))} title="Community guidelines" trailing={<RowChevron />} />
          </ListV5>
          <div className="mx-4 flex flex-col gap-3">
            <ButtonV5 variant="secondary" disabled={out.isPending} onClick={() => out.mutate(undefined, { onSuccess: () => router.replace("/") })}>Sign out</ButtonV5>
            <ButtonV5 variant="ghost" className="text-danger" onClick={() => router.push(settingsHref("delete"))}>Delete account</ButtonV5>
            <p className="px-1 pt-2 text-footnote text-text-tertiary">Circuit beta · Version {APP_VERSION} · Policy {v.policyVersion}</p>
          </div>
        </>
      )}
      <WorkEmailSheet open={verify} onClose={() => setVerify(false)} />
    </SettingsScreen>
  );
}

function SettingsHomeClassic() {
  const router = useRouter();
  const s = useSettings();
  const me = useMe().data;
  const [verify, setVerify] = useState(false);
  const out = useSignOut();
  const v = s.summary;
  // Client-side moves (not <a href>), so the app and its cache stay put.
  const go = (href: string) => () => router.push(href);
  return (
    <SettingsScreen title="Settings" backLabel="Profile" back="/profile">
      {s.isError && !v && <ErrorState className="px-4 lg:px-0" text={loadFailed("your settings")} onRetry={() => void s.refetch()} />}
      {!v && !s.isError && <div className="flex flex-col gap-7 px-4 lg:px-0" aria-label="Loading settings"><Skeleton className="h-40" /><Skeleton className="h-14" /><Skeleton className="h-28" /></div>}
      {v && (
        <>
          <GroupedList header="Account">
            <ListRow className={ROW_INSET} title="Edit profile" subtitle={`${v.name} · ${v.emailHint}`} onClick={go(settingsHref("profile"))} />
            <ListRow className={ROW_INSET} title="Verification" value={me?.level && me.level >= 2 ? `Level ${me.level}` : "Level 1"} subtitle={me?.level && me.level >= 2 ? undefined : "Verify your work email"} onClick={me?.level && me.level >= 2 ? undefined : () => setVerify(true)} />
            <ListRow className={ROW_INSET} title="Privacy" value={v.privacy} onClick={go(settingsHref("privacy"))} />
            <ListRow className={ROW_INSET} title="Notifications" value={v.notifications} onClick={go(settingsHref("notifications"))} />
            <ListRow className={ROW_INSET} title="Blocked people" value={v.blocked ? String(v.blocked) : "None"} onClick={go(settingsHref("blocked"))} />
          </GroupedList>
          {(
            <GroupedList header="Appearance">
              <ListRow className={ROW_INSET} title="Appearance" value={v.appearance} onClick={go(settingsHref("appearance"))} />
            </GroupedList>
          )}
          <GroupedList header="Your data">
            <ListRow className={ROW_INSET} title="Export my data" onClick={go(settingsHref("export"))} />
            <ListRow className={ROW_INSET} title="Delete account" danger onClick={go(settingsHref("delete"))} />
          </GroupedList>
          <GroupedList header="Help">
            <ListRow className={ROW_INSET} title="Help and FAQ" onClick={go(settingsHref("help"))} />
            <ListRow className={ROW_INSET} title="Contact support" onClick={go(`${settingsHref("help")}#contact`)} />
            <ListRow className={ROW_INSET} title="Privacy policy" onClick={go(settingsHref("legal/privacy"))} />
            <ListRow className={ROW_INSET} title="Terms" onClick={go(settingsHref("legal/terms"))} />
            <ListRow className={ROW_INSET} title="Community guidelines" onClick={go(settingsHref("legal/guidelines"))} />
          </GroupedList>
          <div className="px-4 lg:px-0">
            <Button className="w-full" disabled={out.isPending} onClick={() => out.mutate(undefined, { onSuccess: () => router.replace("/") })}>Sign out</Button>
            <p className="t-footnote mt-6 px-4 text-text-muted">Circuit beta · Version {APP_VERSION} · Policy {v.policyVersion}</p>
          </div>
        </>
      )}
      <WorkEmailSheet open={verify} onClose={() => setVerify(false)} />
    </SettingsScreen>
  );
}
