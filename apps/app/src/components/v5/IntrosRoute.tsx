"use client";

import { notFound } from "next/navigation";
import { useEffect, useState } from "react";
import { UI_V2_MODE, useUiV2 } from "@/lib/uiV2";

/**
 * /intros exists only under v5. The Intros tab itself is drawn by the shell's pager, so this route only owns the URL. With the flag off the
 * old UI has no such page: the normal 404 screen. In `preview` builds it waits for the browser's choice (`?ui=v2`) before deciding.
 */
export function IntrosRoute() {
  const v5 = useUiV2();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []); // eslint-disable-line react-hooks/set-state-in-effect
  if (UI_V2_MODE === "off" || (mounted && !v5)) notFound();
  return null;
}
