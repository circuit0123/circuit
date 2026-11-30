"use client";

import { Button, Chip, IconButton, PinIcon, SearchIcon, SegmentedControl, StartupLogo, Tag, VouchIcon, tintFor } from "@circuit/ui/v5";
import { ErrorState } from "@circuit/ui";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { GeoJSONSource, Map as MapLibreMap, Marker } from "maplibre-gl";
import {
  activeFilters, hiringState, kmOrNull, loadFailed, metaLine, startupHref, useHere, useMapPins, useMe, useStartup,
  type Bounds, type DiscoverFilters, type StartupTile,
} from "@/data";
import { mapStyle } from "@/lib/mapStyle";
import { ClaimSheet } from "../startups/ClaimSheet";
import { useAskIntro } from "../home/IntroSheet";
import "maplibre-gl/dist/maplibre-gl.css";

type Pin = StartupTile & { lat: number; lng: number };
type View = { lng: number; lat: number; zoom: number; selected: number | null };

/** The map's place, zoom and selected pin, kept for the session so Back (or a reload) comes back to the same spot (DESIGN.md §4). */
const VIEW_KEY = "circuit.discover.map5";
const readView = (): View | null => { try { return JSON.parse(sessionStorage.getItem(VIEW_KEY) ?? "null"); } catch { return null; } };
const saveView = (v: View) => { try { sessionStorage.setItem(VIEW_KEY, JSON.stringify(v)); } catch { /* not kept */ } };

/** Bounds around a point when there is no map to ask (no WebGL): roughly the 15 km the first view shows. */
const around = (c: { lat: number; lng: number }): Bounds => ({ west: c.lng - 0.16, east: c.lng + 0.16, south: c.lat - 0.14, north: c.lat + 0.14 });
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A pin or cluster is a real button with a 54px hit area; the drawn shape sits inside it (kit: Map). */
const HIT = "group relative flex size-13.5 items-center justify-center rounded-full";
const claimedShape = (id: number, name: string, logo: string | null) => {
  const wrap = document.createElement("span");
  wrap.setAttribute("aria-hidden", "true");
  wrap.className = "relative flex size-10 items-center justify-center overflow-hidden rounded-[27%] text-callout font-semibold ring-2 ring-text group-data-[selected=true]:size-12.5 group-data-[selected=true]:ring-3 group-data-[selected=true]:ring-accent";
  if (logo) {
    const img = document.createElement("img");
    img.alt = ""; img.src = logo; img.referrerPolicy = "no-referrer"; img.className = "size-full object-cover";
    img.onerror = () => { img.remove(); wrap.className += ` ${tintFor(id)}`; wrap.textContent = name.trim().charAt(0).toUpperCase(); };
    wrap.className += " bg-surface-raised";
    wrap.append(img);
  } else {
    wrap.className += ` ${tintFor(id)}`;
    wrap.textContent = name.trim().charAt(0).toUpperCase();
  }
  const tail = document.createElement("span");
  tail.setAttribute("aria-hidden", "true");
  tail.className = "absolute bottom-1.5 hidden size-2 rotate-45 bg-accent group-data-[selected=true]:block";
  return [wrap, tail];
};
const listedShape = (name: string) => {
  const wrap = document.createElement("span");
  wrap.setAttribute("aria-hidden", "true");
  wrap.className = "flex size-7.5 items-center justify-center rounded-full bg-surface-raised text-subhead font-semibold text-text-secondary ring-1 ring-icon-muted group-data-[selected=true]:ring-2 group-data-[selected=true]:ring-accent";
  wrap.textContent = name.trim().charAt(0).toUpperCase();
  return [wrap];
};
const clusterShape = (n: number) => {
  const wrap = document.createElement("span");
  wrap.setAttribute("aria-hidden", "true");
  wrap.className = "flex size-11.5 items-center justify-center rounded-full bg-accent-soft text-headline font-bold text-accent-soft-text ring-2 ring-accent";
  wrap.textContent = String(n);
  return [wrap];
};

type Props = { visible: boolean; filters: DiscoverFilters; onFilters: (f: DiscoverFilters) => void; onOpenFilters: () => void; onList: () => void };

/**
 * Discover → Map, v5 (Map.dc.html): a vector map in the kit's colours with OpenFreeMap tiles. Claimed startups are logo tiles, listed ones
 * grey lettermarks (they only ever offer Claim), crowded ones merge into counted clusters that zoom in when tapped. A pin tap only selects
 * it and opens the sheet. Pins sit at the neighbourhood, never at an address (the API already guarantees that; the sheet says so).
 * Drawn in a layer of its own; hidden, not destroyed, while a pushed screen shows, so Back finds the same pin and zoom.
 */
export function MapV5({ visible, filters, onFilters, onOpenFilters, onList }: Props) {
  const here = useHere();
  const me = useMe().data;
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const markers = useRef(new Map<string, { marker: Marker; el: HTMLButtonElement }>());
  const meMarker = useRef<Marker | null>(null);
  const byId = useRef(new Map<number, Pin>());
  const [first] = useState<View>(() => readView() ?? { ...here, zoom: 11, selected: null });
  const start = useRef<View>(first);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [selected, setSelected] = useState<number | null>(first.selected);
  const [ready, setReady] = useState(false);
  const [broken, setBroken] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState<string | null>(null);
  const [onCircuit, setOnCircuit] = useState(false);
  const pins = useMapPins(bounds ?? (broken ? around(here) : null), filters);
  const sectors = useMemo(() => [...new Set(pins.pins.map((p) => p.sector).filter(Boolean))].slice(0, 4), [pins.pins]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pins.pins.filter((p) =>
      (!onCircuit || p.verified) && (!sector || p.sector === sector) &&
      (!q || [p.name, p.sector, p.area].some((t) => t?.toLowerCase().includes(q))));
  }, [pins.pins, query, sector, onCircuit]);
  const sel = shown.find((p) => p.id === selected) ?? null;

  useEffect(() => { setMounted(true); }, []); // eslint-disable-line react-hooks/set-state-in-effect

  // Create the map once.
  useEffect(() => {
    if (!mounted || !box.current) return;
    let gone = false;
    void (async () => {
      try {
        const ml = await import("maplibre-gl");
        // MapLibre 6 runs its tile work in a module worker that sits next to its own file; the bundler emits it as an asset here.
        ml.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
        if (gone || !box.current) return;
        const m = new ml.Map({
          container: box.current,
          center: [start.current.lng, start.current.lat],
          zoom: start.current.zoom,
          style: mapStyle(window.location.origin),
          attributionControl: { compact: false }, // the OpenStreetMap credit is always shown
          dragRotate: false,
          pitchWithRotate: false,
        });
        m.touchZoomRotate.disableRotation();
        map.current = m;
        const report = () => {
          const b = m.getBounds();
          setBounds({ west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth() });
          const c = m.getCenter();
          start.current = { ...start.current, lng: c.lng, lat: c.lat, zoom: m.getZoom() };
          saveView(start.current);
        };
        report();
        m.on("moveend", report);
        m.on("load", () => {
          // The pins: a clustered GeoJSON source. The (invisible) layer is what makes MapLibre load its tiles for querySourceFeatures.
          m.addSource("pins", { type: "geojson", data: { type: "FeatureCollection", features: [] }, cluster: true, clusterRadius: 50, clusterMaxZoom: 15 });
          m.addLayer({ id: "pins-probe", type: "circle", source: "pins", paint: { "circle-radius": 1, "circle-opacity": 0 } });
          setReady(true);
        });
        // A tile that can't load (offline, slow 3G) leaves the plain land colour; only other errors are worth a warning.
        m.on("error", (e) => { if (!/tile|fetch|Failed|NetworkError/i.test(String(e.error?.message))) console.warn("[map]", e.error?.message ?? e); });
      } catch (e) {
        console.warn("[map] could not start", e);
        if (!gone) setBroken(true);
      }
    })();
    const placed = markers.current;
    return () => {
      gone = true;
      map.current?.remove();
      map.current = null;
      meMarker.current = null;
      placed.clear();
      setReady(false);
    };
  }, [mounted]);

  // Back from a pushed screen: the layer was hidden, so the canvas needs its size again.
  useEffect(() => { if (visible) map.current?.resize(); }, [visible]);

  // Keep the selection for Back and reloads.
  useEffect(() => { start.current = { ...start.current, selected }; saveView(start.current); }, [selected]);

  // Pins in, as a clustered source.
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    byId.current = new Map(shown.map((p) => [p.id, p]));
    (m.getSource("pins") as GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: shown.map((p) => ({ type: "Feature", properties: { id: p.id }, geometry: { type: "Point", coordinates: [p.lng, p.lat] } })),
    });
  }, [shown, ready]);

  // Pins and clusters as real buttons (keyboard and screen readers reach them), kept in step with what the source draws.
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    let cancelled = false;
    const sync = () => {
      if (cancelled || !m.getSource("pins") || !m.isSourceLoaded("pins")) return;
      void import("maplibre-gl").then((ml) => {
        if (cancelled) return;
        const seen = new Map<string, { id: number | null; cluster: number | null; count: number; lng: number; lat: number }>();
        for (const f of m.querySourceFeatures("pins")) {
          const p = f.properties ?? {};
          const [lng, lat] = (f.geometry as { coordinates: number[] }).coordinates;
          if (p.cluster) seen.set(`c${p.cluster_id}`, { id: null, cluster: p.cluster_id, count: p.point_count, lng, lat });
          else seen.set(`p${p.id}`, { id: p.id, cluster: null, count: 1, lng, lat });
        }
        for (const [key, x] of markers.current) if (!seen.has(key)) { x.marker.remove(); markers.current.delete(key); }
        for (const [key, s] of seen) {
          const pin = s.id === null ? null : byId.current.get(s.id);
          if (s.id !== null && !pin) continue; // filtered out a moment ago
          let x = markers.current.get(key);
          if (!x) {
            const el = document.createElement("button");
            el.type = "button";
            el.className = HIT;
            if (pin) {
              el.append(...(pin.verified ? claimedShape(pin.id, pin.name, pin.logo) : listedShape(pin.name)));
              el.addEventListener("click", (e) => { e.stopPropagation(); setSelected(pin.id); });
            } else {
              el.append(...clusterShape(s.count));
              el.setAttribute("aria-label", `${s.count} startups here, zoom in`);
              el.addEventListener("click", async (e) => {
                e.stopPropagation();
                const zoom = await (m.getSource("pins") as GeoJSONSource).getClusterExpansionZoom(s.cluster!);
                m.easeTo({ center: [s.lng, s.lat], zoom, duration: reduced() ? 0 : 350 });
              });
            }
            x = { marker: new ml.Marker({ element: el }).setLngLat([s.lng, s.lat]).addTo(m), el };
            markers.current.set(key, x);
          }
          if (pin) {
            x.el.setAttribute("aria-label", metaLine(pin.name, pin.sector, pin.area, pin.hiring ? "hiring" : pin.verified ? null : "listed from public info"));
            x.el.setAttribute("aria-pressed", String(pin.id === selected));
            x.el.dataset.selected = String(pin.id === selected);
            x.el.dataset.kind = pin.verified ? "claimed" : "listed";
          } else x.el.dataset.kind = "cluster";
        }
      });
    };
    sync();
    const onData = (e: { sourceId?: string }) => { if (e.sourceId === "pins") sync(); };
    m.on("sourcedata", onData);
    m.on("moveend", sync);
    return () => { cancelled = true; m.off("sourcedata", onData); m.off("moveend", sync); };
  }, [ready, shown, selected]);

  // You are here: only when the member has told us where they are (never a guess at the city centre).
  const where = me?.location ?? null;
  useEffect(() => {
    const m = map.current;
    if (!m || !ready || !where) return;
    void import("maplibre-gl").then((ml) => {
      if (!map.current) return;
      meMarker.current?.remove();
      const el = document.createElement("div");
      el.setAttribute("role", "img");
      el.setAttribute("aria-label", "You are here");
      el.className = "flex size-12 items-center justify-center rounded-full bg-accent/16";
      const dot = document.createElement("span");
      dot.className = "size-5 rounded-full bg-text ring-4 ring-bg";
      el.append(dot);
      meMarker.current = new ml.Marker({ element: el }).setLngLat([where.lng, where.lat]).addTo(m);
    });
  }, [ready, where?.lat, where?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // A pin the sheet would cover glides up into the open part of the map.
  useEffect(() => {
    const m = map.current;
    const p = shown.find((x) => x.id === selected);
    if (!m || !p || window.innerWidth >= 1024) return;
    const y = m.project([p.lng, p.lat]).y;
    if (y > m.getContainer().clientHeight * 0.45) m.easeTo({ center: [p.lng, p.lat], offset: [0, -m.getContainer().clientHeight * 0.2], duration: reduced() ? 0 : 350 });
  }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps

  // Esc closes the sheet.
  useEffect(() => {
    if (selected === null) return;
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [selected]);

  if (!mounted) return null;
  const n = activeFilters(filters, "map");
  const empty = (bounds || broken) && !pins.isPending && !pins.isError && !pins.tooWide && shown.length === 0;
  return createPortal(
    <div
      className={`fixed inset-x-0 bottom-[calc(3.25rem+env(safe-area-inset-bottom))] top-[var(--dev-bar,0rem)] z-10 bg-bg lg:bottom-0 lg:left-60${visible ? "" : " hidden"}`}
      data-no-swipe
      aria-label="Map of startups near you"
      role="region"
    >
      {/* MapLibre makes its container `position: relative`, so the container fills a positioned wrapper instead of being one. */}
      <div className={`absolute inset-0${broken ? " hidden" : ""}`}><div ref={box} className="size-full" /></div>
      {broken && (
        <div className="absolute inset-x-0 bottom-0 top-36 overflow-y-auto px-4 pb-48">
          <ErrorState text="The map can't load on this device. Here are the same startups as a list." />
          <ul className="mt-6" aria-label="Startups on the map">
            {shown.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => setSelected(p.id)} aria-pressed={p.id === selected} aria-label={metaLine(p.name, p.hiring ? "hiring" : "not hiring")} className="flex min-h-11 w-full items-center justify-between gap-4 border-b border-border text-left">
                  <span className="text-body">{p.name}</span><span className="text-subhead text-text-secondary">{p.hiring ? "Hiring" : "Not hiring right now"}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="absolute inset-x-3 top-3 flex flex-col gap-2 lg:left-6 lg:right-auto lg:w-105">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <label htmlFor="map-search" className="sr-only">Search the map</label>
            <span aria-hidden className="pointer-events-none absolute left-3 top-2.5 text-text-secondary"><SearchIcon size={20} /></span>
            <input
              id="map-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search startups here" autoComplete="off"
              className="h-10 w-full rounded-md border-0 bg-surface/92 pl-10 pr-3 text-body text-text shadow-lift placeholder:text-text-tertiary"
            />
          </div>
          <SegmentedControl label="View" items={[{ id: "list", label: "List" }, { id: "map", label: "Map" }]} value="map" onChange={(id) => { if (id === "list") onList(); }} className="shrink-0 bg-surface/92" />
        </div>
        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none]" role="group" aria-label="Map filters">
          <Backed><Chip label="Hiring" selected={filters.hiringOnly} onToggle={() => onFilters({ ...filters, hiringOnly: !filters.hiringOnly })} /></Backed>
          <Backed><Chip label="Within 5 km" selected={filters.distanceKm === 5} onToggle={() => onFilters({ ...filters, distanceKm: filters.distanceKm === 5 ? null : 5 })} /></Backed>
          <Backed><Chip label="On Circuit" selected={onCircuit} onToggle={setOnCircuit} /></Backed>
          {sectors.map((s) => <Backed key={s}><Chip label={s} selected={sector === s} onToggle={(on) => setSector(on ? s : null)} /></Backed>)}
          <Backed><Chip label={n > 0 ? `Filters · ${n}` : "Filters"} selected={n > 0} onToggle={onOpenFilters} /></Backed>
        </div>
        {pins.isError && <p role="alert" className="rounded-md bg-surface/92 px-3 py-2 text-subhead">{loadFailed("startups on the map")}</p>}
        {pins.tooWide && <p role="status" className="rounded-md bg-surface/92 px-3 py-2 text-subhead">Zoom in to see startups.</p>}
        {empty && <p className="rounded-md bg-surface/92 px-3 py-2 text-subhead">No startups here match these filters. Zoom out or clear a filter.</p>}
      </div>

      {where && !broken && (
        <div className="absolute right-3 top-32 lg:right-6">
          <IconButton label="Centre on me" onClick={() => map.current?.easeTo({ center: [where.lng, where.lat], zoom: Math.max(map.current.getZoom(), 13), duration: reduced() ? 0 : 350 })}><PinIcon size={22} /></IconButton>
        </div>
      )}

      {sel && <PinSheet key={sel.id} pin={sel} onClose={() => setSelected(null)} />}
    </div>,
    document.body,
  );
}

/** A chip floating on the map needs its own backing, or the roads show through its empty fill. */
const Backed = ({ children }: { children: React.ReactNode }) => <span className="shrink-0 rounded-full bg-surface/92">{children}</span>;

/**
 * The selected startup (Map.dc.html): logo, name, where, a Hiring tag, then View and one primary action. Claimed: "Get introduced" to a
 * founder you can reach (the same rule as the Startup page). Listed: only "Claim", and only for founders. Never an intro to a listing.
 */
function PinSheet({ pin, onClose }: { pin: Pin; onClose: () => void }) {
  const router = useRouter();
  const me = useMe().data;
  const ask = useAskIntro();
  const page = useStartup(pin.id).data;
  const [claim, setClaim] = useState(false);
  const target = pin.verified && !me?.isMinor ? page?.founders.find((f) => !f.isMe && !f.connected) : undefined;
  const state = hiringState(pin);
  const second = !!target || !!page?.canClaim;
  return (
    <section aria-label="Selected startup" className="enter absolute inset-x-3 bottom-8 rounded-xl bg-surface px-4 pb-4 pt-3 shadow-lift lg:bottom-8 lg:left-6 lg:right-auto lg:w-105">
      <div className="flex items-center gap-3">
        <StartupLogo id={pin.id} name={pin.name} src={pin.logo} size={44} />
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-1.5 text-headline">
            <span className="truncate">{pin.name}</span>
            {pin.verified && <span className="text-accent" role="img" aria-label="On Circuit"><VouchIcon size={14} strokeWidth={2.2} /></span>}
          </h2>
          <p className="text-subhead text-text-secondary">{metaLine(pin.sector, pin.area, pin.km !== null ? `${kmOrNull(pin.km)} from you` : null)}</p>
        </div>
        {state !== "none" && <Tag tone="accent">{pin.openRoles > 0 ? `Hiring ${pin.openRoles}` : "Hiring"}</Tag>}
        {state === "none" && !pin.verified && <Tag>Listed</Tag>}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Button variant="secondary" className={second ? "col-span-1" : "col-span-3"} onClick={() => router.push(startupHref(pin.id))}>View</Button>
        {target ? (
          <Button className="col-span-2" onClick={() => ask({ id: target.id, name: target.name })}>Get introduced</Button>
        ) : page?.canClaim ? (
          <Button className="col-span-2" onClick={() => setClaim(true)}>Claim</Button>
        ) : null}
      </div>
      <p className="mt-2.5 text-center text-caption text-text-secondary">Pins show the neighbourhood, never an exact address.</p>
      {page?.canClaim && <ClaimSheet open={claim} onClose={() => setClaim(false)} startup={page} />}
    </section>
  );
}
