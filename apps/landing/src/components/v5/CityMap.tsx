"use client";

import { Chip, CloseIcon, IconButton, SearchIcon, StartupLogo, buttonClasses } from "@circuit/ui/v5";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { PILOT_SLUG } from "@/lib/env";
import { useCityStartups, type CityStartup } from "@/lib/cityStartups";
import { MESSAGES } from "@/lib/waitlist";
import { CtaLink } from "../CtaLink";
import { metaLine, sectorLabel } from "./cityFormat";

// The map needs the browser (WebGL, the tile worker): it is fetched only once there are startups to draw.
const CityMapCanvas = dynamic(() => import("./CityMapCanvas"), { ssr: false });

/** Counts under 5 are never shown (the same small-count rule as the dashboards). */
const MIN_COUNT = 5;
const SRC = `landing-${PILOT_SLUG}`;

/** The row's own call to action. A claimed startup can be asked for an intro; a listed one can only be claimed, by its founder. */
function Action({ s, long }: { s: CityStartup; long?: boolean }) {
  const claimed = s.claimed;
  return (
    <CtaLink
      src={SRC}
      role={claimed ? undefined : "founder"}
      aria-label={`${long ? (claimed ? "Join to get introduced to" : "Join to claim") : claimed ? "Get introduced to" : "Claim"} ${s.name}`} // starts with the visible words
      className={buttonClasses(claimed ? "secondary" : "ghost", "small", "shrink-0")}
    >
      {long ? (claimed ? "Join to get introduced" : "Join to claim") : claimed ? "Get introduced" : "Claim"}
    </CtaLink>
  );
}

/**
 * The public city map (design-kit MapWeb): the startups of the pilot city as a list and a map, no sign-in. The list and the map show the
 * same startups; picking one in either selects it in both. Every call to action leads into the app's join screen (or the waitlist form,
 * like every other call to action on this site). Only company facts are shown: the API sends nothing about people.
 */
export function CityMap({ city }: { city: string }) {
  const data = useCityStartups(city);
  const [query, setQuery] = useState("");
  const [hiring, setHiring] = useState(false);
  const [onCircuit, setOnCircuit] = useState(false);
  const [sector, setSector] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [broken, setBroken] = useState(false);

  const all = useMemo(() => (data.status === "ready" ? data.startups : []), [data]);
  const sectors = useMemo(() => {
    const n = new Map<string, number>();
    for (const s of all) if (s.sector) n.set(s.sector, (n.get(s.sector) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => k);
  }, [all]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(
      (s) =>
        (!hiring || s.hiring || s.open_roles > 0) &&
        (!onCircuit || s.claimed) &&
        (!sector || s.sector === sector) &&
        (!q || [s.name, sectorLabel(s.sector), s.area].some((t) => t?.toLowerCase().includes(q))),
    );
  }, [all, query, hiring, onCircuit, sector]);
  const sel = shown.find((s) => s.id === selected) ?? null;

  // Esc closes the card.
  useEffect(() => {
    if (selected === null) return;
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [selected]);

  const ready = data.status === "ready";
  // Desktop: exactly the space under the site header (5.25rem), the list scrolling in its own panel, so the map and its credit are always in view.
  const count = all.length >= MIN_COUNT ? ` · ${all.length} startups` : "";
  return (
    <div className="flex flex-col lg:grid lg:h-[calc(100dvh-5.25rem)] lg:grid-cols-[27.5rem_1fr]">
      <section aria-label={`Startups in ${city}`} className="order-2 flex flex-col gap-4 px-4 pb-16 pt-6 lg:order-1 lg:min-h-0 lg:overflow-y-auto lg:px-6">
        <p className="font-mono text-caption uppercase tracking-widest text-text-secondary">{city}{count}</p>
        <h1 className="text-display text-text">{city}&rsquo;s startups, one intro away.</h1>
        <p className="text-body text-text-secondary">Every pin is a real team nearby. Ask someone you both know to introduce you.</p>

        {ready && all.length > 0 && (
          <>
            <div className="relative">
              <label htmlFor="city-search" className="sr-only">Search startups</label>
              <span aria-hidden className="pointer-events-none absolute left-3 top-3 text-text-secondary"><SearchIcon size={20} /></span>
              <input
                id="city-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search startups" autoComplete="off"
                className="h-11 w-full rounded-md border-0 bg-surface pl-10 pr-3 text-body text-text placeholder:text-text-tertiary"
              />
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filters">
              <Chip label="Hiring" selected={hiring} onToggle={setHiring} />
              <Chip label="On Circuit" selected={onCircuit} onToggle={setOnCircuit} />
              {sectors.map((s) => <Chip key={s} label={sectorLabel(s)} selected={sector === s} onToggle={(on) => setSector(on ? s : null)} />)}
            </div>
            <p className="text-caption text-text-tertiary">Pins show the neighbourhood, never an exact address.</p>
          </>
        )}

        {data.status === "loading" && <p role="status" className="text-body text-text-secondary">Loading startups…</p>}
        {data.status === "error" && (
          <div role="alert" className="flex flex-col items-start gap-3">
            <p className="text-body text-text-secondary">{data.limited ? MESSAGES.limited : MESSAGES.down}</p>
            {!data.limited && <button type="button" onClick={data.retry} className={buttonClasses("secondary", "small")}>Try again</button>}
          </div>
        )}
        {ready && all.length === 0 && <p className="text-body text-text-secondary">No startups are listed in {city} yet. Join the beta and be the first to put yours on the map.</p>}
        {ready && all.length > 0 && shown.length === 0 && <p role="status" className="text-body text-text-secondary">No startups match. Clear a filter or change the search.</p>}

        {shown.length > 0 && (
          <ul aria-label="Startups" className="flex flex-col">
            {shown.map((s) => (
              <li key={s.id} className="flex items-center gap-2 border-b border-border py-2">
                <button
                  type="button" onClick={() => setSelected(s.id)} aria-pressed={s.id === selected}
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md text-left"
                >
                  <StartupLogo id={s.id} name={s.name} src={s.logo} size={40} />
                  <span className="min-w-0">
                    <span className="block truncate text-headline text-text">{s.name}</span>
                    <span className="block text-subhead text-text-secondary">{metaLine(s)}</span>
                  </span>
                </button>
                <Action s={s} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {ready && all.length > 0 && !broken && (
        <section aria-label={`Map of startups in ${city}`} className="relative order-1 h-96 lg:order-2 lg:h-full">
          <CityMapCanvas startups={shown} selected={selected} onSelect={setSelected} onBroken={() => setBroken(true)} />
          {sel && (
            <div role="group" aria-label={sel.name} className="absolute inset-x-3 bottom-8 z-10 flex items-center gap-3 rounded-lg bg-surface p-3 shadow-lift lg:inset-x-auto lg:left-6 lg:w-96">
              <StartupLogo id={sel.id} name={sel.name} src={sel.logo} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-headline text-text">{sel.name}</p>
                <p className="text-subhead text-text-secondary">{metaLine(sel)}</p>
                <div className="mt-2"><Action s={sel} long /></div>
              </div>
              <IconButton label="Close" onClick={() => setSelected(null)}><CloseIcon size={22} /></IconButton>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
