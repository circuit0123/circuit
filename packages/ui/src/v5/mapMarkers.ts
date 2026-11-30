import { tintFor } from "./Avatar";

/**
 * The map's pins as plain DOM (MapLibre markers are elements, not React). Shared by the app's map and the landing site's city map so a pin
 * looks the same in both (design-kit/COMPONENTS.md "Map"). A pin or cluster is a real button with a 54px hit area; the drawn shape sits
 * inside it. The shapes read `data-selected` on that button (the `group`), so selecting a pin is one attribute change.
 */
export const MARKER_HIT = "group relative flex size-13.5 items-center justify-center rounded-full";

export const claimedShape = (id: number, name: string, logo: string | null): HTMLElement[] => {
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

export const listedShape = (name: string): HTMLElement[] => {
  const wrap = document.createElement("span");
  wrap.setAttribute("aria-hidden", "true");
  wrap.className = "flex size-7.5 items-center justify-center rounded-full bg-surface-raised text-subhead font-semibold text-text-secondary ring-1 ring-icon-muted group-data-[selected=true]:ring-2 group-data-[selected=true]:ring-accent";
  wrap.textContent = name.trim().charAt(0).toUpperCase();
  return [wrap];
};

export const clusterShape = (n: number): HTMLElement[] => {
  const wrap = document.createElement("span");
  wrap.setAttribute("aria-hidden", "true");
  wrap.className = "flex size-11.5 items-center justify-center rounded-full bg-accent-soft text-headline font-bold text-accent-soft-text ring-2 ring-accent";
  wrap.textContent = String(n);
  return [wrap];
};
