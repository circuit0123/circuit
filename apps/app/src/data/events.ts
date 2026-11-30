"use client";

import { useState } from "react";
import { MOCK } from "./mocks/config";

/**
 * Events (Event.dc.html) are not built on the backend: partner mode and events are Stage 4g. The screen exists so it can be reviewed, but
 * it has no endpoint, so it is available in mock mode only and the real app answers 404. When the endpoint exists, only this hook changes.
 */
export type EventPage = {
  id: number;
  title: string;
  host: { name: string; isCircuit: boolean };
  /** ISO strings, in the event's own time zone offset. */
  startsAt: string;
  endsAt: string;
  venue: string;
  city: string;
  about: string;
  cover: string | null;
  going: Array<{ id: number; name: string; photo: string | null }>;
  /** How many are going in total (the names above are the ones you may see). */
  goingCount: number;
  /** "Request to join": the host approves, and the address is shared then. */
  requested: boolean;
};

const SAMPLE: EventPage = {
  id: 1,
  title: "Circuit Night",
  host: { name: "Circuit", isCircuit: true },
  startsAt: "2026-12-04T19:00:00+05:30",
  endsAt: "2026-12-04T21:30:00+05:30",
  venue: "Venue shared once you're approved",
  city: "Chennai",
  about: "Short demos, then tables by topic. Everyone leaves with three people to follow up with.",
  cover: null,
  going: [{ id: 901, name: "Meera", photo: null }, { id: 902, name: "Arun", photo: null }, { id: 903, name: "Ishaan", photo: null }],
  goingCount: 3,
  requested: false,
};

export function useEvent(id: number) {
  const [requested, setRequested] = useState(false);
  const available = MOCK && Number.isFinite(id) && id > 0;
  return {
    data: available ? { ...SAMPLE, id, requested } : undefined,
    notFound: !available,
    request: () => setRequested(true),
    withdraw: () => setRequested(false),
  };
}
