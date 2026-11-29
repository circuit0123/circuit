"use client";

import { EmptyState, ErrorState, Skeleton, firstName, useToast } from "@circuit/ui";
import { BackButton, Button, IconButton, MoreIcon, NavHeader } from "@circuit/ui/v5";
import { notFound, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { loadFailed, newMessageHref, useFeatures, useIntroPath, useMe, useMemberPosts, useProfile, type PersonView } from "@/data";
import { useAskIntro } from "../home/IntroSheet";
import { goBack } from "../jobs/JobScreen";
import { About, BuildLogGrid, CircuitsList, Highlights, ProfileTabs } from "../profile/parts";
import { PersonSheets } from "../profile/Person";
import { ProfileHeroV5, TagRows } from "./profileUi";

type SheetName = null | "menu" | "report" | "block" | "remove";

/**
 * Someone else's profile under v5 (Profile.dc.html with the person's actions where Edit profile sits): Connect is the one primary, then
 * Message, and "Ask for an intro via <name>" when a warm path exists. A private profile shows the hero and one line. Under-18 rules as before:
 * no intro row for an under-18 viewer, strangers can't message. Share, Report, Block and Remove live behind the "…" button.
 */
export function PersonV5({ id }: { id: number }) {
  const router = useRouter();
  const me = useMe().data;
  const q = useProfile(id);
  const p = q.data;
  const [sheet, setSheet] = useState<SheetName>(null);
  useEffect(() => { if (me && me.id === id) router.replace("/profile"); }, [me, id, router]);
  if (q.notFound) notFound();
  const back = () => goBack(router, "/discover?s=people");

  return (
    <div className="bg-bg text-text">
      <NavHeader
        leading={<BackButton to="Discover" href="/discover?s=people" onNavigate={back} />}
        trailing={p && <IconButton label="More: share, report, block" onClick={() => setSheet("menu")}><MoreIcon size={22} /></IconButton>}
      />
      {q.isPending && <div className="px-4 pt-4" aria-label="Loading profile"><Skeleton round className="h-20 w-20" /><Skeleton className="mt-4 h-7 w-48" /><Skeleton className="mt-6 h-13" /></div>}
      {q.isError && !q.notFound && <ErrorState className="px-4 pt-6" text={loadFailed("this profile")} onRetry={() => void q.refetch()} />}
      {p && (p.hidden ? <Private p={p} /> : <Body p={p} connect={(note) => q.connect.mutate(note)} />)}
      {p && <PersonSheets p={p} sheet={sheet} setSheet={setSheet} report={q.report} block={() => q.block.mutateAsync()} remove={() => q.remove.mutateAsync()} onBlocked={() => router.replace("/")} />}
    </div>
  );
}

const mutualsOf = (p: PersonView) => (p.mutuals ? `${p.mutuals} mutual connection${p.mutuals === 1 ? "" : "s"}` : null);

function Private({ p }: { p: PersonView }) {
  return (
    <>
      <ProfileHeroV5 id={p.id} name={p.name} level={p.level} line={p.role} photo={p.photo} />
      <div className="mx-4 mt-6"><EmptyState text="This profile is private." /></div>
    </>
  );
}

function Body({ p, connect }: { p: PersonView; connect: (note: string) => void }) {
  const router = useRouter();
  const toast = useToast();
  const ask = useAskIntro();
  const features = useFeatures();
  const posts = useMemberPosts(p.id);
  const me = useMe().data;
  // Under-18 members can't start contact with people they don't know (DESIGN.md §8), so they get no intro row.
  const path = useIntroPath(p.connection === "connected" || me?.isMinor ? null : p.id);
  const via = path.data?.via ?? null;
  const first = firstName(p.name);

  const connectButton =
    p.connection === "connected" ? <Button variant="secondary" disabled>Connected</Button>
      : p.connection === "incoming" ? <Button onClick={() => router.push("/inbox")}>Answer request</Button>
      : p.connection === "pending" ? <Button variant="secondary" disabled>Request sent</Button>
      : <Button onClick={() => { connect(""); toast({ text: `Request sent to ${first}.` }); }}>Connect</Button>;

  return (
    <>
      <ProfileHeroV5 id={p.id} name={p.name} level={p.level} line={[p.line, mutualsOf(p)].filter(Boolean).join(" · ")} org={p.org} photo={p.photo} bio={p.bio} />
      <div className="mx-4 mt-5 grid grid-cols-2 gap-3">
        {connectButton}
        <Button variant="secondary" disabled={!p.canMessage} onClick={() => router.push(newMessageHref(p.id))}>Message</Button>
      </div>
      {!p.canMessage && <p className="mx-4 mt-2 text-footnote text-text-secondary">{first} only takes messages from connections.</p>}
      {via && (
        <div className="mx-4 mt-3">
          <Button variant="ghost" className="w-full" onClick={() => ask({ id: p.id, name: p.name })}>Ask for an intro via {via.name}</Button>
        </div>
      )}
      <TagRows offers={p.offers} needs={p.needs} />
      {p.highlights.length > 0 && <div className="mx-4 mt-6"><Highlights items={p.highlights} level={2} /></div>}
      <section aria-label={`${first}'s work`} className="mx-4 mb-8 mt-6">
        <ProfileTabs
          logs={posts.on}
          circuits={features.on("circuits") && p.circuits !== null}
          render={(t) =>
            t === "logs" ? (
              <BuildLogGrid posts={posts.posts} isPending={posts.isPending} isError={posts.isError} onRetry={() => void posts.refetch()} empty={<EmptyState text={`${first} hasn't posted a build log yet.`} />} />
            ) : t === "circuits" ? (
              <CircuitsList items={p.circuits ?? []} empty={`No circuits with ${first} yet.`} />
            ) : (
              <About p={p} />
            )
          }
        />
      </section>
    </>
  );
}
