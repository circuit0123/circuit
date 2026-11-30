import { mapStyle as kitMapStyle } from "@circuit/ui/v5";
import { BASE_PATH, MAP_VECTOR_URL } from "./env";

/** The kit's map style, pointed at this app's glyph files and tile source. `origin` is passed in so the style is the same on the server and in tests. */
export const mapStyle = (origin: string) => kitMapStyle({ glyphs: `${origin}${BASE_PATH}/map-fonts/{fontstack}/{range}.pbf`, tiles: MAP_VECTOR_URL });
