"use client";

import { MARKER_HIT, claimedShape, clusterShape, listedShape, mapStyle } from "@circuit/ui/v5";
import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap, Marker } from "maplibre-gl";
import { MAP_VECTOR_URL } from "@/lib/env";
import type { CityStartup } from "@/lib/cityStartups";
import { pinLabel } from "./cityFormat";
import "maplibre-gl/dist/maplibre-gl.css";

type Props = {
  startups: CityStartup[];
  selected: number | null;
  onSelect: (id: number | null) => void;
  /** The map could not start (no WebGL): the page keeps the list and hides the map. */
  onBroken: () => void;
};

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The public city map: the kit's vector map (the same style and pins as the app's map) with every pin a real button. Pins are a clustered
 * GeoJSON source; the buttons are kept in step with what the source draws (the standard MapLibre pattern). Pins sit at the neighbourhood,
 * never at an address (the API only sends the coarse pin). Loaded in the browser only, from the page's own origin plus OpenFreeMap tiles.
 */
export default function CityMapCanvas({ startups, selected, onSelect, onBroken }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const markers = useRef(new Map<string, { marker: Marker; el: HTMLButtonElement }>());
  const byId = useRef(new Map<number, CityStartup>());
  const [ready, setReady] = useState(false);
  const first = useRef(startups);
  const onSelectRef = useRef(onSelect);
  const onBrokenRef = useRef(onBroken);
  useEffect(() => { onSelectRef.current = onSelect; onBrokenRef.current = onBroken; });

  // Create the map once, framed around everything the first list holds.
  useEffect(() => {
    if (!box.current) return;
    let gone = false;
    void (async () => {
      try {
        const ml = await import("maplibre-gl");
        // MapLibre 6 runs its tile work in a module worker that sits next to its own file; the bundler emits it as an asset here.
        ml.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
        if (gone || !box.current) return;
        const pts = first.current;
        const lngs = pts.map((s) => s.lng);
        const lats = pts.map((s) => s.lat);
        const m = new ml.Map({
          container: box.current,
          bounds: [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
          fitBoundsOptions: { padding: 64, maxZoom: 14 },
          style: mapStyle({ glyphs: `${window.location.origin}/map-fonts/{fontstack}/{range}.pbf`, tiles: MAP_VECTOR_URL }),
          attributionControl: { compact: false }, // the OpenStreetMap credit is always shown
          dragRotate: false,
          pitchWithRotate: false,
        });
        m.touchZoomRotate.disableRotation();
        map.current = m;
        m.on("load", () => {
          // The (invisible) layer is what makes MapLibre load its tiles for querySourceFeatures.
          m.addSource("pins", { type: "geojson", data: { type: "FeatureCollection", features: [] }, cluster: true, clusterRadius: 50, clusterMaxZoom: 15 });
          m.addLayer({ id: "pins-probe", type: "circle", source: "pins", paint: { "circle-radius": 1, "circle-opacity": 0 } });
          setReady(true);
        });
        m.on("click", () => onSelectRef.current(null));
        // A tile that can't load (offline, slow 3G) leaves the plain land colour; only other errors are worth a warning.
        m.on("error", (e) => { if (!/tile|fetch|Failed|NetworkError/i.test(String(e.error?.message))) console.warn("[map]", e.error?.message ?? e); });
      } catch (e) {
        console.warn("[map] could not start", e);
        if (!gone) onBrokenRef.current();
      }
    })();
    const placed = markers.current;
    return () => {
      gone = true;
      map.current?.remove();
      map.current = null;
      placed.clear();
      setReady(false);
    };
  }, []);

  // Pins in, as a clustered source.
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    byId.current = new Map(startups.map((s) => [s.id, s]));
    (m.getSource("pins") as GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: startups.map((s) => ({ type: "Feature", properties: { id: s.id }, geometry: { type: "Point", coordinates: [s.lng, s.lat] } })),
    });
  }, [startups, ready]);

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
            el.className = MARKER_HIT;
            if (pin) {
              el.append(...(pin.claimed ? claimedShape(pin.id, pin.name, pin.logo) : listedShape(pin.name)));
              el.addEventListener("click", (e) => { e.stopPropagation(); onSelectRef.current(pin.id); });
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
            x.el.setAttribute("aria-label", pinLabel(pin));
            x.el.setAttribute("aria-pressed", String(pin.id === selected));
            x.el.dataset.selected = String(pin.id === selected);
            x.el.dataset.kind = pin.claimed ? "claimed" : "listed";
          } else x.el.dataset.kind = "cluster";
        }
      });
    };
    sync();
    const onData = (e: { sourceId?: string }) => { if (e.sourceId === "pins") sync(); };
    m.on("sourcedata", onData);
    m.on("moveend", sync);
    return () => { cancelled = true; m.off("sourcedata", onData); m.off("moveend", sync); };
  }, [ready, startups, selected]);

  // A pin picked from the list comes into view.
  useEffect(() => {
    const m = map.current;
    const s = startups.find((x) => x.id === selected);
    if (!m || !ready || !s) return;
    const b = m.getBounds();
    if (!b.contains([s.lng, s.lat])) m.easeTo({ center: [s.lng, s.lat], zoom: Math.max(m.getZoom(), 13), duration: reduced() ? 0 : 350 });
  }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={box} className="size-full" />;
}
