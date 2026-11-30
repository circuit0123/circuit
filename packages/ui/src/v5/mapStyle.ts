import type { ExpressionSpecification, StyleSpecification } from "maplibre-gl";

/**
 * The v5 map's look (design-kit/COMPONENTS.md "Map"): the one place the kit gives raw colour values, so they live here as named
 * constants and nowhere else. Vector tiles come from OpenFreeMap (OpenMapTiles schema); labels are Geist Mono, uppercase, from the glyph
 * files we ship in /public/map-fonts (`make map-glyphs`). Attribution is always shown (OpenStreetMap's licence).
 */
export const MAP_COLOURS = {
  land: "#0F1311",
  water: "#0B1C22",
  river: "#123039",
  park: "#12201A",
  road: "#2A2F2C",
  label: "#8A918D",
  labelHalo: "#0F1311",
} as const;

export const MAP_ATTRIBUTION = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a> · <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a>';

const FONT = ["GeistMono-Medium"];
const NAME: ExpressionSpecification = ["coalesce", ["get", "name:latin"], ["get", "name_en"], ["get", "name"]];

/**
 * `glyphs` is the full glyph URL template (`<origin><base path>/map-fonts/{fontstack}/{range}.pbf`) and `tiles` the TileJSON URL.
 * Both are passed in (never read from `window` or the environment here) so the app and the landing site share this file and the
 * style is the same on the server and in tests.
 */
export function mapStyle({ glyphs, tiles }: { glyphs: string; tiles: string }): StyleSpecification {
  const c = MAP_COLOURS;
  return {
    version: 8,
    glyphs,
    sources: { omt: { type: "vector", url: tiles, attribution: MAP_ATTRIBUTION } },
    layers: [
      { id: "land", type: "background", paint: { "background-color": c.land } },
      { id: "park", type: "fill", source: "omt", "source-layer": "park", paint: { "fill-color": c.park } },
      { id: "landcover-green", type: "fill", source: "omt", "source-layer": "landcover", filter: ["in", "class", "wood", "grass"], paint: { "fill-color": c.park, "fill-opacity": 0.6 } },
      { id: "water", type: "fill", source: "omt", "source-layer": "water", paint: { "fill-color": c.water } },
      { id: "river", type: "line", source: "omt", "source-layer": "waterway", paint: { "line-color": c.river, "line-width": ["interpolate", ["linear"], ["zoom"], 8, 1, 14, 4] } },
      {
        id: "roads", type: "line", source: "omt", "source-layer": "transportation", minzoom: 9,
        filter: ["in", "class", "motorway", "trunk", "primary", "secondary", "tertiary", "minor", "service"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": c.road, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.6, 14, 3, 18, 10] },
      },
      {
        id: "places", type: "symbol", source: "omt", "source-layer": "place", minzoom: 9,
        filter: ["in", "class", "city", "town", "suburb", "neighbourhood", "quarter"],
        layout: { "text-field": NAME, "text-font": FONT, "text-size": 11, "text-transform": "uppercase", "text-letter-spacing": 0.12, "text-max-width": 8 },
        paint: { "text-color": c.label, "text-halo-color": c.labelHalo, "text-halo-width": 1.5 },
      },
    ],
  };
}
