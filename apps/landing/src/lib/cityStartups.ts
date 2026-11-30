"use client";

import { useCallback, useEffect, useState } from "react";
import { startupLogoSrc } from "@circuit/ui/v5";
import { API_URL } from "./env";

const BRANDFETCH_CLIENT_ID = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID ?? "";

/** One startup on the public city map (GET /api/public/startups; backend/apps/startups/public_api.py). Company facts only, at the coarse pin. */
export type CityStartup = {
  id: number;
  name: string;
  sector: string;
  area: string | null;
  hiring: boolean;
  open_roles: number;
  claimed: boolean;
  logo: string | null; // claimed startups only; the browser fills in a Brandfetch link for a listed one
  website_domain: string | null; // listed (unclaimed) startups only
  lat: number;
  lng: number;
};

export type CityState =
  | { status: "loading" }
  | { status: "error"; limited: boolean }
  | { status: "ready"; startups: CityStartup[] };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** One call with an 8 second timeout. Network errors and 5xx are retried once after a second; anything else is final. */
async function load(city: string, retry = true): Promise<CityState> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetch(`${API_URL}/api/public/startups?city=${encodeURIComponent(city)}`, { signal: ctl.signal });
    if (res.ok) {
      const body: unknown = await res.json();
      // A listed startup's logo comes from Brandfetch (its domain), a claimed one keeps its upload; the rows and the card just draw `logo`.
      if (Array.isArray(body)) return { status: "ready", startups: (body as CityStartup[]).map((s) => ({ ...s, logo: startupLogoSrc({ logo: s.logo, domain: s.website_domain, claimed: s.claimed }, BRANDFETCH_CLIENT_ID) })) };
      return { status: "error", limited: false };
    }
    if (res.status === 429) return { status: "error", limited: true };
    if (res.status < 500) return { status: "error", limited: false };
  } catch {
    // network error or timeout: fall through to the retry
  } finally {
    clearTimeout(timer);
  }
  if (!retry) return { status: "error", limited: false };
  await wait(1000);
  return load(city, false);
}

/** The city's startups, read in the browser (the list is always current, and logo links are short-lived). `retry` asks again after an error. */
export function useCityStartups(city: string): CityState & { retry: () => void } {
  const [state, setState] = useState<CityState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let gone = false;
    void load(city).then((s) => { if (!gone) setState(s); });
    return () => { gone = true; };
  }, [city, attempt]);
  const retry = useCallback(() => { setState({ status: "loading" }); setAttempt((n) => n + 1); }, []);
  return { ...state, retry };
}
