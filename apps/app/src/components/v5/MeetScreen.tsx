"use client";

import { Avatar, BackButton, BottomBar, Button, GroupedList, NavHeader, Row, Tag } from "@circuit/ui/v5";
import { Skeleton, firstName } from "@circuit/ui";
import { useRouter } from "next/navigation";
import { introFailureText, useMeetPerson, useSkipToday } from "@/data";
import { goBack } from "../jobs/JobScreen";
import { useAskIntro } from "../home/IntroSheet";
import { Cover, metaOf } from "./introUi";

/**
 * Intro detail, "Meet <person>" (IntroDetail.dc.html), at /intros/<person id>: who they are, who would introduce you, why the two of you,
 * and the one primary action, which opens the Ask sheet. What the kit draws that we have no data for is left out: the voucher's quote and
 * "Suggest a time". When the Ask button is off it says why (no shared connection, this week's intros used, under 18).
 */
export function MeetScreen({ id }: { id: number }) {
  const router = useRouter();
  const m = useMeetPerson(id);
  const ask = useAskIntro();
  const skip = useSkipToday();
  const { person, card, via } = m;
  const back = <BackButton to="Intros" href="/intros" onNavigate={() => goBack(router, "/intros")} />;

  if (m.isPending) return <div className="bg-bg text-text"><NavHeader leading={back} /><div className="mx-4 mt-3"><Skeleton className="h-48" /></div></div>;
  if (!person || m.notFound) {
    return (
      <div className="bg-bg text-text">
        <NavHeader leading={back} />
        <h1 className="mx-4 mt-3 text-title1">We couldn&apos;t find that person</h1>
        <p className="mx-4 mt-2 text-body text-text-secondary">They may not be in today&apos;s suggestions any more. You can find people in Discover.</p>
      </div>
    );
  }

  const name = firstName(person.name);
  const requested = card?.answered === "intro";
  const reason = m.blocker ? introFailureText(m.blocker, name) : requested ? "We'll tell you when they reply." : undefined;
  const label = via ? `Ask ${firstName(via.name)} to intro` : `Send request to ${name}`;
  const trust = via ? `${firstName(via.name)} sees it first. ${name} only hears if they say yes.` : `${name} can say yes or no. A request stays open for 7 days.`;

  return (
    <div className="bg-bg text-text">
      <NavHeader leading={back} />
      <div className="enter px-4">
        <div className="relative h-48 overflow-hidden rounded-lg bg-surface-raised"><Cover id={person.id} name={person.name} src={person.photo} /></div>
        {card && <div className="mt-4"><Tag tone="accent">{requested ? "Intro · requested" : "Intro · new today"}</Tag></div>}
        <h1 className="mt-3 text-title1">Meet {person.name}</h1>
        {metaOf(person) && <p className="mt-1 text-subhead text-text-secondary">{metaOf(person)}</p>}

        {via && (
          <GroupedList header="Introduced by" flush className="mt-6">
            <Row leading={<Avatar id={via.id} name={via.name} size={36} />} title={via.name} subtitle={via.role} />
          </GroupedList>
        )}

        {card && (
          <section className="mt-6">
            <h2 className="text-headline">Why you two</h2>
            <p className="mt-2 text-body">{[card.reason, card.detail].filter(Boolean).join(" ")}</p>
            {card.offers.length > 0 && (
              <>
                <p className="mt-3 text-subhead text-text-secondary">They can offer you</p>
                <ul className="mt-2 flex flex-wrap gap-2">{card.offers.map((o) => <li key={o}><Tag>{o}</Tag></li>)}</ul>
              </>
            )}
          </section>
        )}
      </div>

      <BottomBar note={trust} className="mt-8">
        <Button className="w-full" disabled={!!m.blocker || requested || m.pathPending} reason={reason} onClick={() => ask({ id: person.id, name: person.name, fromDrop: !!card })}>
          {requested ? "Requested" : label}
        </Button>
        {card && card.answered === null && (
          <Button variant="ghost" className="mt-2 w-full" disabled={skip.isPending} onClick={() => skip.mutate(person.id, { onSuccess: () => goBack(router, "/intros") })}>Not now</Button>
        )}
      </BottomBar>
    </div>
  );
}
