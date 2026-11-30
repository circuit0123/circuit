import type { MetadataRoute } from "next";
import { PAGES } from "@/content/pages";
import { LANDING_URL, PILOT_SLUG } from "@/lib/env";
import { UI_V2_ON } from "@/lib/uiV2";

export const dynamic = "force-static";

/** Public pages worth indexing. The legal holding pages stay out. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${LANDING_URL}/`, changeFrequency: "monthly", priority: 1 },
    ...PAGES.map((p) => ({ url: `${LANDING_URL}/${p.slug}/`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...(UI_V2_ON && PILOT_SLUG ? [{ url: `${LANDING_URL}/${PILOT_SLUG}/`, changeFrequency: "daily" as const, priority: 0.8 }] : []), // the city map; hidden in preview
  ];
}
