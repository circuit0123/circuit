"use client";

import { Chip, IconButton, SegmentedControl, PinIcon, SearchIcon } from "@circuit/ui/v5";
import { Button, EmptyState, ErrorState, Skeleton, useTabSwipeLock } from "@circuit/ui";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  NO_FILTERS, SEGMENTS, activeFilters, applicationsHref, loadFailed, memberHref, useDiscoverJobs, useDiscoverPeople, useDiscoverSearch,
  useDiscoverStartups, useMe, useMyApplications, usePromotion, useSkillsInDemand, type DiscoverFilters, type Segment,
} from "@/data";
import Link from "next/link";
import { FilterSheet } from "../discover/FilterSheet";
import { PromotedSlot } from "../discover/parts";
import { useAskIntro } from "../home/IntroSheet";
import { HomeHeader } from "./HomeHeader";
import { PersonRow, RoleRow, StartupRow } from "./discoverUi";

/** MapLibre is big: it loads only when the map is first opened (DESIGN.md §11). Phase 10 rebuilds the map; until then v5 reuses it. */
const MapView = dynamic(() => import("../discover/MapView").then((m) => m.MapView), { ssr: false });

const KEY = "circuit.discover.segment";
const LIST: Segment[] = ["people", "startups", "jobs"];
const isSegment = (s: string | null): s is Segment => SEGMENTS.some((x) => x.id === s);

/**
 * Discover, v5 (Discover.dc.html): title and a map button, one search field, People · Startups · Jobs, filter chips, then plain rows
 * ("Agritech · Guindy · 3.2 km" and one tag). Students start on Jobs, everyone else on People; `?s=` picks one and the last choice is kept
 * for the session. The kit's "Featured this week" card is left out: we have no featuring, and promoted items are only the labelled slot.
 */
export function DiscoverV5() {
  const me = useMe().data;
  const path = usePathname();
  const [picked, setPicked] = useState<Segment | null>(null);
  const [filters, setFilters] = useState<DiscoverFilters>(NO_FILTERS);
  const [sector, setSector] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    if (path !== "/discover") return;
    const fromUrl = new URLSearchParams(window.location.search).get("s");
    let saved: string | null = null;
    try { saved = sessionStorage.getItem(KEY); } catch { /* no storage: start fresh */ }
    const s = isSegment(fromUrl) ? fromUrl : isSegment(saved) ? saved : null;
    if (s) setPicked(s); // eslint-disable-line react-hooks/set-state-in-effect
  }, [path]);
  const seg: Segment = picked ?? (me?.role === "student" ? "jobs" : "people");
  const pick = (s: Segment) => {
    setPicked(s);
    try { sessionStorage.setItem(KEY, s); } catch { /* not remembered */ }
  };

  const here = path === "/discover";
  const map = seg === "map";
  useTabSwipeLock(here && map); // the map owns every gesture (DESIGN.md §3)
  const n = activeFilters(filters, seg);
  const set = (patch: Partial<DiscoverFilters>) => setFilters((f) => ({ ...f, ...patch }));

  if (map) {
    return (
      <>
        <h1 className="sr-only">Discover</h1>
        <MapView
          visible={here}
          filters={filters}
          onFilters={setFilters}
          onOpenFilters={() => setSheet(true)}
          segment={<SegmentedControl label="Discover sections" items={SEGMENTS} value={seg} onChange={(id) => pick(id as Segment)} />}
        />
        <FilterSheet open={sheet} onClose={() => setSheet(false)} segment={seg} value={filters} onApply={setFilters} />
      </>
    );
  }

  return (
    <div className="bg-bg text-text">
      <HomeHeader />
      <div className="mt-2 flex items-end justify-between gap-3 px-4">
        <h1 className="text-title1">Discover</h1>
        <IconButton label="Map view" onClick={() => pick("map")}><PinIcon size={22} /></IconButton>
      </div>
      <div className="relative mx-4 mt-3">
        <label htmlFor="discover-q" className="sr-only">Search people, startups and roles</label>
        <span aria-hidden className="pointer-events-none absolute left-3 top-2.5 text-icon-muted"><SearchIcon size={20} /></span>
        <input
          id="discover-q"
          type="search"
          autoComplete="off"
          placeholder="Startups, people, skills"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-10 w-full rounded-sm bg-surface-raised pl-10 pr-3 text-body text-text outline-none placeholder:text-text-tertiary"
        />
      </div>
      <SegmentedControl
        label="Discover sections"
        items={SEGMENTS.filter((x) => LIST.includes(x.id))}
        value={LIST.includes(seg) ? seg : "people"}
        onChange={(id) => { pick(id as Segment); setSector(null); }}
        className="mx-4 mt-3"
      />
      {!query.trim() && (
        <div className="scroller mt-3 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Filters">
          {seg === "startups" && <Chip label="Hiring" selected={filters.hiringOnly} onToggle={(on) => set({ hiringOnly: on })} />}
          {(seg === "startups" || seg === "jobs") && <Chip label="Within 5 km" selected={filters.distanceKm === 5} onToggle={(on) => set({ distanceKm: on ? 5 : null })} />}
          {seg === "startups" && <Chip label="On Circuit" selected={filters.verifiedOnly} onToggle={(on) => set({ verifiedOnly: on })} />}
          {seg === "jobs" && <Chip label="Internships" selected={filters.kind === "internship"} onToggle={(on) => set({ kind: on ? "internship" : null })} />}
          {seg === "people" && <Chip label="On Circuit" selected={filters.verifiedOnly} onToggle={(on) => set({ verifiedOnly: on })} />}
          <Chip label={n > 0 ? `Filters · ${n}` : "Filters"} selected={false} onToggle={() => setSheet(true)} />
        </div>
      )}
      <div className="mt-3 pb-6">
        {query.trim() ? <SearchResults query={query} /> : seg === "people" ? <People filters={filters} /> : seg === "startups" ? (
          <Startups filters={filters} sector={sector} onSector={setSector} onClear={() => { setFilters(NO_FILTERS); setSector(null); }} />
        ) : <Jobs filters={filters} onClear={() => setFilters(NO_FILTERS)} />}
      </div>
      <FilterSheet open={sheet} onClose={() => setSheet(false)} segment={seg} value={filters} onApply={setFilters} />
    </div>
  );
}

function Rows({ n = 4 }: { n?: number }) {
  return (
    <div className="flex flex-col gap-4 px-4" aria-busy="true" aria-label="Loading">
      {Array.from({ length: n }, (_, i) => <div key={i} className="flex items-center gap-3"><Skeleton className="size-11" /><div className="flex-1"><Skeleton className="h-5 w-2/3" /><Skeleton className="mt-2 h-4 w-1/2" /></div></div>)}
    </div>
  );
}

const Heading = ({ children }: { children: React.ReactNode }) => <h2 className="mb-1 px-4 text-subhead font-medium text-text-secondary">{children}</h2>;

function People({ filters }: { filters: DiscoverFilters }) {
  const me = useMe().data;
  const people = useDiscoverPeople(filters);
  const ask = useAskIntro();
  return (
    <section aria-label="People">
      <Heading>Near you, matched on skills</Heading>
      {people.isPending ? <Rows /> : people.isError ? <ErrorState className="px-4" text={loadFailed("people")} onRetry={() => people.refetch()} /> : people.items.length === 0 ? (
        <EmptyState className="px-4" text="No matches here yet. Add what you need and what you can offer, and new people show up each morning." />
      ) : (
        <ul aria-label="People">
          {people.items.map((p) => {
            const href = memberHref(p.id);
            // Under-18 members can't start contact with people they don't know (DESIGN.md §8), so their rows carry no intro.
            return <PersonRow key={p.id} person={p} href={href} onOpen={href || me?.isMinor ? undefined : () => ask({ id: p.id, name: p.name })} />;
          })}
        </ul>
      )}
    </section>
  );
}

function Startups({ filters, sector, onSector, onClear }: { filters: DiscoverFilters; sector: string | null; onSector: (s: string | null) => void; onClear: () => void }) {
  const startups = useDiscoverStartups(filters);
  const promo = usePromotion("startups");
  const [hidden, setHidden] = useState(false);
  const sectors = useMemo(() => [...new Set(startups.items.map((s) => s.sector).filter(Boolean))].slice(0, 4), [startups.items]);
  const items = sector ? startups.items.filter((s) => s.sector === sector) : startups.items;
  return (
    <section aria-label="Startups">
      {sectors.length > 0 && (
        <div className="scroller mb-3 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Sectors">
          {sectors.map((s) => <Chip key={s} label={s} selected={sector === s} onToggle={(on) => onSector(on ? s : null)} />)}
        </div>
      )}
      {promo && !hidden && <div className="mb-4"><PromotedSlot promotion={promo} onHide={() => setHidden(true)} /></div>}
      <Heading>Startups near you</Heading>
      {startups.isPending ? <Rows /> : startups.isError ? <ErrorState className="px-4" text={loadFailed("startups")} onRetry={() => startups.refetch()} /> : items.length === 0 ? (
        <EmptyState className="px-4" text="No startups match these filters nearby. Try a wider distance." action={activeFilters(filters, "startups") > 0 || sector ? <Button onClick={onClear}>Clear filters</Button> : undefined} />
      ) : (
        <ul aria-label="Startups">{items.map((s) => <StartupRow key={s.id} startup={s} />)}</ul>
      )}
    </section>
  );
}

function Jobs({ filters, onClear }: { filters: DiscoverFilters; onClear: () => void }) {
  const me = useMe().data;
  const jobs = useDiscoverJobs(filters);
  const skills = useSkillsInDemand();
  const apps = useMyApplications();
  const promo = usePromotion("jobs");
  const [hidden, setHidden] = useState(false);
  const count = apps.data?.length ?? 0;
  return (
    <div className="flex flex-col gap-6">
      {skills.text && (
        <section aria-label="Skills in demand" className="px-4">
          <h2 className="mb-1 text-subhead font-medium text-text-secondary">Skills in demand near you</h2>
          <p className="max-w-[540px] text-body">{skills.text}</p>
        </section>
      )}
      <section aria-label="Roles near you">
        {promo && !hidden && <div className="mb-4"><PromotedSlot promotion={promo} onHide={() => setHidden(true)} /></div>}
        <Heading>Roles that fit your skills</Heading>
        {count > 0 && (
          <Link href={applicationsHref} className="tap mx-4 mb-2 flex min-h-11 items-center justify-between rounded-md bg-surface px-4 text-body">
            Your applications<span className="num text-subhead text-text-secondary">{count}</span>
          </Link>
        )}
        {jobs.isPending ? <Rows /> : jobs.isError ? <ErrorState className="px-4" text={loadFailed("jobs")} onRetry={() => jobs.refetch()} /> : jobs.items.length === 0 ? (
          <EmptyState
            className="px-4"
            text={me?.isMinor ? "Roles from verified startups near you will show up here." : activeFilters(filters, "jobs") > 0 ? "No roles match these filters yet." : "No open roles near you right now. Follow startups to hear when they hire."}
            action={activeFilters(filters, "jobs") > 0 ? <Button onClick={onClear}>Clear filters</Button> : undefined}
          />
        ) : (
          <ul aria-label="Roles">{jobs.items.map((j) => <RoleRow key={j.id} job={j} />)}</ul>
        )}
      </section>
    </div>
  );
}

/** One search over People, Startups and Roles. */
function SearchResults({ query }: { query: string }) {
  const r = useDiscoverSearch(query);
  const ask = useAskIntro();
  const me = useMe().data;
  if (r.isPending) return <Rows />;
  if (r.isError) return <ErrorState className="px-4" text={loadFailed("search results")} />;
  if (r.people.length + r.startups.length + r.jobs.length === 0) return <EmptyState className="px-4" text={`Nothing matches “${query.trim()}”. Try a skill, a startup or a role.`} />;
  return (
    <div className="flex flex-col gap-6" aria-live="polite">
      {r.startups.length > 0 && <section aria-label="Startups found"><Heading>Startups</Heading><ul>{r.startups.slice(0, 6).map((s) => <StartupRow key={s.id} startup={s} />)}</ul></section>}
      {r.jobs.length > 0 && <section aria-label="Roles found"><Heading>Roles</Heading><ul>{r.jobs.slice(0, 5).map((j) => <RoleRow key={j.id} job={j} />)}</ul></section>}
      {r.people.length > 0 && (
        <section aria-label="People found"><Heading>People</Heading>
          <ul>{r.people.slice(0, 6).map((p) => {
            const href = memberHref(p.id);
            return <PersonRow key={p.id} person={p} href={href} onOpen={href || me?.isMinor ? undefined : () => ask({ id: p.id, name: p.name })} />;
          })}</ul>
        </section>
      )}
    </div>
  );
}
