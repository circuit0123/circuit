"use client";

import { ErrorState, EmptyState, Section, Skeleton, useToast } from "@circuit/ui";
import { Button, ChevronIcon } from "@circuit/ui/v5";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { composeHref, loadFailed, memberHref, settingsHref, useFeatures, useMyProfile } from "@/data";
import { About, BuildLogGrid, CircuitsList, Highlights, ProfileTabs, StrengthMeter } from "../profile/parts";
import { ProfileHeader } from "./ProfileHeader";
import { ProfileHeroV5, TagRows } from "./profileUi";

/**
 * Your own profile under v5 (Profile.dc.html): the hero, Edit profile (the one primary) and Share, the strength meter (only you see it),
 * "Can help with" and "Looking for", then Build logs · Circuits · About. Left out of the kit's drawing: "Vouched by" and the Vouches count
 * (there is no vouching), and like counts (no public counts, F15).
 */
export function ProfileV5() {
  const router = useRouter();
  const toast = useToast();
  const q = useMyProfile();
  const features = useFeatures();
  const p = q.data;

  const share = async () => {
    const url = `${window.location.origin}${memberHref(p!.id)}`;
    try {
      if (navigator.share) { await navigator.share({ title: p!.name, url }); return; }
      await navigator.clipboard.writeText(url);
      toast({ text: "Link copied." });
    } catch { /* the share sheet was closed */ }
  };

  return (
    <div className="bg-bg text-text">
      <ProfileHeader />
      {q.isError && !p && <Section><ErrorState text={loadFailed("your profile")} onRetry={q.refetch} /></Section>}
      {!p && !q.isError && (
        <div className="px-4 pt-4" aria-label="Loading your profile"><Skeleton round className="h-20 w-20" /><Skeleton className="mt-4 h-7 w-48" /><Skeleton className="mt-6 h-13" /></div>
      )}
      {p && (
        <>
          <ProfileHeroV5 id={p.id} name={p.name} level={p.level} line={p.line} org={p.org} photo={p.photo} bio={p.bio} minor={p.minor} />
          {p.minor && <p className="mx-4 mt-3 text-subhead text-text-secondary">Your profile is private. Only your connections and people in your organisation can see it.</p>}
          <div className="mx-4 mt-5 grid grid-cols-2 gap-3">
            <Button onClick={() => router.push(settingsHref("profile"))}>Edit profile</Button>
            <Button variant="secondary" onClick={() => void share()}>Share</Button>
          </div>
          {features.on("circuits") && (
            <Link href="/circuits" className="tap mx-4 mt-3 flex min-h-13 items-center justify-between rounded-md bg-surface px-4 text-callout font-semibold">
              Circuits<span className="text-icon-muted"><ChevronIcon size={20} /></span>
            </Link>
          )}
          {q.strength && <div className="mx-4 mt-5"><StrengthMeter strength={q.strength} /></div>}
          {p.offers.length === 0 && p.needs.length === 0
            ? <div className="mx-4 mt-6"><EmptyState text="Add what you can offer and what you need, so we can find your people." action={<Button variant="secondary" onClick={() => router.push(settingsHref("profile"))}>Add them</Button>} /></div>
            : <TagRows offers={p.offers} needs={p.needs} />}
          {p.highlights.length > 0 && <div className="mx-4 mt-6"><Highlights items={p.highlights} level={2} /></div>}
          <section aria-label="Your work" className="mx-4 mb-8 mt-6">
            <ProfileTabs
              logs={q.posts.on}
              circuits={p.circuits !== null}
              render={(t) =>
                t === "logs" ? (
                  <BuildLogGrid
                    posts={q.posts.posts}
                    isPending={q.posts.isPending}
                    isError={q.posts.isError}
                    onRetry={() => void q.posts.refetch()}
                    empty={<EmptyState text="Your build logs show here. Share what you're working on." action={composeHref ? <Button variant="secondary" onClick={() => router.push(composeHref!)}>New build log</Button> : undefined} />}
                  />
                ) : t === "circuits" ? (
                  <CircuitsList items={p.circuits ?? []} empty="Circuits you take part in show here." />
                ) : (
                  <About p={p} />
                )
              }
            />
          </section>
        </>
      )}
    </div>
  );
}
