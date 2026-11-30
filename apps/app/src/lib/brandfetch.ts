import { startupLogoSrc } from "@circuit/ui/v5";
import { UI_V2_MODE } from "./uiV2";

const CLIENT_ID = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID ?? "";

/**
 * The logo address for a startup (Phase 12): its upload, else Brandfetch for a listed one, else null (lettermark). Only while v2 is showing,
 * so the old screens never call Brandfetch (their images send no referrer, which Brandfetch refuses). Mappers run after the data loads,
 * so the browser has already said which UI it shows.
 */
export function logoFor(s: { logo?: string | null; domain?: string | null; claimed: boolean }): string | null {
  const v2 = UI_V2_MODE === "on" || (typeof document !== "undefined" && document.documentElement.dataset.ui === "v2");
  return startupLogoSrc(s, v2 ? CLIENT_ID : "");
}
