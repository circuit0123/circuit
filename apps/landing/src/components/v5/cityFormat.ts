import type { CityStartup } from "@/lib/cityStartups";

const SECTORS: Record<string, string> = { d2c: "D2C", saas: "SaaS", deeptech: "Deep tech" };
/** "healthtech" → "Healthtech". The sector list is fixed; a few need their own spelling (the app's `sectorLabel` does the same). */
export const sectorLabel = (s: string) => SECTORS[s.toLowerCase()] ?? (s ? s[0].toUpperCase() + s.slice(1).replace(/_/g, " ") : "");

const hiringText = (s: CityStartup) => (s.open_roles > 0 ? `Hiring ${s.open_roles}` : s.hiring ? "Hiring" : null);

/** "Agritech · Guindy · Hiring 2", or "Zetapulse"-style "Deep tech · Perungudi · listed from public info" for a startup nobody has claimed yet. */
export function metaLine(s: CityStartup): string {
  return [sectorLabel(s.sector), s.area, hiringText(s), s.claimed ? null : "listed from public info"].filter(Boolean).join(" · ");
}

/** What a screen reader hears for a pin: "Name, sector, area, hiring". */
export function pinLabel(s: CityStartup): string {
  return [s.name, sectorLabel(s.sector), s.area, hiringText(s)?.toLowerCase() ?? (s.claimed ? null : "listed from public info")].filter(Boolean).join(", ");
}
