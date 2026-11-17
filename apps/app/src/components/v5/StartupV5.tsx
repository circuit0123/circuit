"use client";

import { Avatar, AvatarStack, BackButton, Button, GroupedList, IconButton, JobsIcon, MoreIcon, NavHeader, Row, RowChevron, StartupLogo, Tag } from "@circuit/ui/v5";
import { ErrorState, Skeleton, VerifiedBadge, firstName, useToast } from "@circuit/ui";
import { notFound, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  hiringState, kmOrNull, loadFailed, metaLine, roleHref, useFollow, useFollows, useInterest, useIntroPath, useMe, useStartup, useStartupJobs,
  type StartupFounder, type StartupPage,
} from "@/data";
import { useAskIntro } from "../home/IntroSheet";
import { goBack } from "../jobs/JobScreen";
import { ClaimSheet } from "../startups/ClaimSheet";
import { MoreSheet } from "../startups/StartupScreen";

/**
 * Startup page, v5 (Startup.dc.html): logo, name and a tag (On Circuit or Listed), "Sector · Area · km", about, who is on the team, then
 * Follow and one primary action, then Open roles. A claimed startup offers "Ask for an intro" (to a founder you can reach); a listed one
 * says it came from public info and offers founders "Claim this startup", never an intro. The kit's cover photo and Share are left out
 * (we have no cover image and no share link). No public counts; the team sees its own views and interest.
 */
export function StartupV5({ id }: { id: number }) {
  const router = useRouter();
  const q = useStartup(id);
  const s = q.data;
  const [menu, setMenu] = useState(false);
  if (q.notFound || !Number.isFinite(id)) notFound();
  const back = <BackButton to="Discover" href="/discover" onNavigate={() => goBack(router, "/discover?s=startups")} />;

  return (
    <div className="bg-bg text-text">
      <NavHeader leading={back} trailing={s && <IconButton label="More" onClick={() => setMenu(true)}><MoreIcon size={22} /></IconButton>} />
      {q.isPending && <div className="mx-4 mt-3"><Skeleton className="size-16" /><Skeleton className="mt-4 h-10 w-2/3" /><Skeleton className="mt-6 h-12" /></div>}
      {q.isError && !q.notFound && <ErrorState className="px-4 pt-6" text={loadFailed("this startup")} onRetry={() => q.refetch()} />}
      {s && <Page s={s} />}
      {s && <MoreSheet open={menu} onClose={() => setMenu(false)} startup={s} />}
    </div>
  );
}

function Page({ s }: { s: StartupPage }) {
  const me = useMe().data;
  const ask = useAskIntro();
  const follows = useFollows();
  const follow = useFollow();
  const jobs = useStartupJobs(s.hiring && s.openRoles > 0 ? s.id : null);
  const interest = useInterest(s.id, s.interested);
  const toast = useToast();
  const [claim, setClaim] = useState(false);
  const following = follows.data?.has(s.id) ?? false;
  const roles = jobs.data ?? [];
  const state = hiringState(s); // `hiring` comes from the API alone: it already says false to an under-18 on an unverified startup
  const minor = !!me?.isMinor;
  // A claimed startup: an intro goes to a founder you are not already connected to. A listed one never offers an intro.
  const target = s.claimed && !minor ? s.founders.find((f) => !f.isMe && !f.connected) : undefined;
  const primary = target
    ? { label: "Ask for an intro", run: () => ask({ id: target.id, name: target.name }) }
    : s.canClaim ? { label: "Claim this startup", run: () => setClaim(true) } : null;

  useEffect(() => {
    if (window.location.hash === "#hiring" && !jobs.isPending) document.getElementById("hiring")?.scrollIntoView({ block: "start" });
  }, [jobs.isPending]);

  const toggleInterest = async () => {
    const ok = await interest.set(!interest.interested);
    if (!ok) toast({ text: "Couldn't save that. Try again.", tone: "error" });
  };
  const team = s.founders.slice(0, 3);

  return (
    <div className="enter pb-8">
      <header className="px-4">
        <StartupLogo id={s.id} name={s.name} src={s.logo} size={64} className="mt-1" />
        <div className="mt-3 flex items-center gap-2">
          <h1 className="min-w-0 text-title1">{s.name}</h1>
          <Tag tone={s.claimed ? "accent" : "neutral"}>{s.claimed ? "On Circuit" : "Listed"}</Tag>
        </div>
        <p className="mt-0.5 text-body text-text-secondary">{metaLine(s.sector, s.area, kmOrNull(s.km))}</p>
        {s.about && <p className="mt-3 max-w-[540px] text-body">{s.about}</p>}
        {!s.claimed && <p className="mt-3 text-footnote text-text-secondary">Listed from public info. The startup&apos;s team hasn&apos;t claimed this page yet.</p>}
        {team.length > 0 && (
          <AvatarStack
            people={team.map((f) => ({ id: f.id, name: f.name, photo: f.photo }))}
            size={28}
            on="bg"
            label={s.founders.length === 1 ? s.founders[0].name : `${firstName(s.founders[0].name)} and ${s.founders.length - 1} ${s.founders.length === 2 ? "teammate" : "others"}`}
            className="mt-3"
          />
        )}
        <div className={primary ? "mt-4 grid grid-cols-[1fr_2fr] gap-2" : "mt-4"}>
          <Button variant="secondary" onClick={() => follow.mutate({ id: s.id, on: !following })}>{following ? "Following" : "Follow"}</Button>
          {primary && <Button onClick={primary.run}>{primary.label}</Button>}
        </div>
        {s.canShowInterest && (
          <Button variant="secondary" className="mt-2 w-full" disabled={interest.pending} onClick={toggleInterest}>
            {interest.interested ? "Interested · tap to withdraw" : "I'm interested"}
          </Button>
        )}
        {s.privateCounts && (
          <p className="mt-4 text-subhead text-text-secondary">
            Only your team sees this: <span className="num text-text">{s.privateCounts.views}</span> views and <span className="num text-text">{s.privateCounts.interested}</span> interested this month.
          </p>
        )}
      </header>

      {s.canClaim && (
        <>
          <section aria-label="Claim this startup" className="mx-4 mt-6 rounded-md bg-surface p-4">
            <h2 className="text-headline">Is this your startup?</h2>
            <p className="mt-1 text-subhead text-text-secondary">
              {s.claimNudge && s.claimNudge.views != null && s.claimNudge.views > 0
                ? `${s.claimNudge.views} students looked at this page${s.claimNudge.interested != null ? ` and ${s.claimNudge.interested} are interested` : ""}. Claim it to post roles and keep it right.`
                : "Claim it to post roles and keep it right."}
            </p>
          </section>
          <ClaimSheet open={claim} onClose={() => setClaim(false)} startup={s} />
        </>
      )}

      <section id="hiring" aria-label="Open roles" className="mt-6 scroll-mt-16">
        <h2 className="mb-2 px-4 text-headline">{state === "none" ? "Not hiring right now" : "Open roles"}</h2>
        {state === "roles" ? (
          jobs.isPending ? <div className="px-4"><Skeleton className="h-16" /></div> : jobs.isError ? <ErrorState className="px-4" text={loadFailed("open roles")} onRetry={() => jobs.refetch()} /> : (
            <GroupedList>
              {roles.map((j) => (
                <Row key={j.id} href={roleHref(j.id)} icon={<JobsIcon size={20} />} title={j.title} subtitle={metaLine(j.stipend ?? "Stipend not listed", j.kind, j.applied ? "Applied" : j.fit)} trailing={<RowChevron />} />
              ))}
            </GroupedList>
          )
        ) : (
          <div className="px-4">
            {state === "careers" && (
              <a href={s.careersUrl!} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-body underline underline-offset-2">
                Hiring · see their careers page<span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
            <p className="text-body text-text-secondary">{following ? "You're following. We'll tell you when they post a role." : "Follow to hear when they post a role."}</p>
          </div>
        )}
      </section>

      {s.techStack.length > 0 && (
        <section aria-label="Built with" className="mt-6 px-4">
          <h2 className="mb-2 text-headline">Built with</h2>
          <ul className="flex flex-wrap gap-2">{s.techStack.map((t) => <li key={t}><Tag>{t}</Tag></li>)}</ul>
        </section>
      )}
      {s.website && (
        <p className="mt-4 px-4">
          <a href={`https://${s.website}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-body underline underline-offset-2">{s.website}<span className="sr-only"> (opens in a new tab)</span></a>
        </p>
      )}

      {s.logs.length > 0 && (
        <section aria-label="Build logs" className="mt-6 px-4">
          <h2 className="mb-2 text-headline">Build logs</h2>
          <ul className="grid grid-cols-3 gap-1">
            {/* eslint-disable-next-line @next/next/no-img-element -- Supabase Storage serves the sizes (DESIGN.md §11); next/image is not used in the app */}
            {s.logs.map((l) => <li key={l.id}><img src={l.src} alt={l.alt} className="aspect-square w-full rounded-sm object-cover" loading="lazy" /></li>)}
          </ul>
        </section>
      )}

      {s.founders.length > 0 && (
        <GroupedList header="Founders" className="mt-6">
          {s.founders.map((f) => <FounderRow key={f.id} f={f} minor={minor} self={f.isMe ?? f.id === me?.id} />)}
        </GroupedList>
      )}
    </div>
  );
}

/** A founder, with `Intro via X` only when a warm path exists. The API says who would introduce you; mock stand-ins ask `useIntroPath`. */
function FounderRow({ f, minor, self }: { f: StartupFounder; minor: boolean; self: boolean }) {
  const fromApi = f.via !== undefined;
  const path = useIntroPath(minor || self || fromApi ? null : f.id);
  const ask = useAskIntro();
  const via = fromApi ? f.via : path.data?.via;
  const connected = fromApi ? !!f.connected : path.isSuccess && !via;
  return (
    <Row
      leading={<Avatar id={f.id} name={f.name} src={f.photo} size={36} />}
      title={f.name}
      subtitle={f.role}
      trailing={
        !minor && !self && via ? <Button size="small" variant="secondary" onClick={() => ask({ id: f.id, name: f.name })}>Intro via {firstName(via.name)}</Button>
          : !self && connected ? <span className="text-subhead text-text-secondary">Connected</span> : f.level >= 2 ? <VerifiedBadge level={f.level} /> : undefined
      }
    />
  );
}
