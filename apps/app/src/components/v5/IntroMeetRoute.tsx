"use client";

import { notFound } from "next/navigation";
import { useEffect, useState } from "react";
import { UI_V2_MODE, useUiV2 } from "@/lib/uiV2";
import { MeetScreen } from "./MeetScreen";

/** /intros/<person id> exists only under v5, like /intros (the normal 404 screen otherwise). It is a pushed screen, so it draws itself. */
export function IntroMeetRoute({ id }: { id: number }) {
  const v5 = useUiV2();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []); // eslint-disable-line react-hooks/set-state-in-effect
  if (UI_V2_MODE === "off" || (mounted && !v5)) notFound();
  if (!Number.isFinite(id) || id <= 0) notFound();
  return v5 ? <MeetScreen id={id} /> : null;
}
