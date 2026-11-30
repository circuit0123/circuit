/**
 * Brandfetch Logo API (Phase 12): the logo of a listed (unclaimed) startup, from its website domain. Rules from their docs: the link goes
 * straight into an <img> (no proxy, no cache, no image optimiser) and the request must carry a Referer, so StartupLogo uses
 * `strict-origin` for these (Brandfetch sees our site's address, never the page). `fallback/404` makes a brand they don't know fail to
 * load, so StartupLogo's lettermark shows instead of Brandfetch's own placeholder. 128px is twice our largest tile, one size for the cache.
 * Each app passes its own NEXT_PUBLIC_BRANDFETCH_CLIENT_ID (this package can't read the environment).
 */
export const BRANDFETCH_ORIGIN = "https://cdn.brandfetch.io";

const HOST = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export function brandfetchLogo(domain: string | null | undefined, clientId: string | null | undefined): string | null {
  const id = clientId?.trim();
  const host = domain?.trim().toLowerCase().replace(/^www\./, "");
  if (!id || !host || !HOST.test(host)) return null;
  return `${BRANDFETCH_ORIGIN}/domain/${host}/w/128/h/128/fallback/404/icon?c=${encodeURIComponent(id)}`;
}

/** The final `src` for a startup's logo: its upload wins; a listed startup falls back to Brandfetch; otherwise null (lettermark). */
export function startupLogoSrc(s: { logo?: string | null; domain?: string | null; claimed: boolean }, clientId: string | null | undefined): string | null {
  if (s.logo) return s.logo;
  return s.claimed ? null : brandfetchLogo(s.domain, clientId);
}

export const isBrandfetch = (src: string | null | undefined): boolean => !!src && src.startsWith(`${BRANDFETCH_ORIGIN}/`);
