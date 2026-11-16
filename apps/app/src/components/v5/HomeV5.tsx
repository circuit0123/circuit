"use client";

import { EmptyState, Section, Skeleton } from "@circuit/ui";
import { Button } from "@circuit/ui/v5";
import { useRouter } from "next/navigation";
import { useHome, useTodayIntros } from "@/data";
import { Pulse } from "../home/Pulse";
import { HomeHeader } from "./HomeHeader";
import { IntroCarousel } from "./IntroCarousel";

/**
 * Home under v5 (Home.dc.html): the header, Today's intros, then Pulse. Live wire is not here: the kit's Home has none, and where it goes
 * is still open (BACKLOG.md). The kit's Event card waits for partner events (Stage 4g).
 */
export function HomeV5() {
  const home = useHome();
  const intros = useTodayIntros();
  const router = useRouter();
  return (
    <div className="bg-bg text-text">
      <HomeHeader />
      <h1 className="sr-only">Today</h1>
      {!home.ready && <Section><Skeleton className="h-40" /></Section>}
      {home.ready && <IntroCarousel />}
      {home.ready && home.pulse && <Pulse />}
      {home.ready && home.empty && !intros.isPending && intros.items.length === 0 && (
        <Section>
          <EmptyState text="Nothing on Home right now. Look for people and startups near you in Discover." action={<Button variant="secondary" onClick={() => router.push("/discover")}>Go to Discover</Button>} />
        </Section>
      )}
    </div>
  );
}
