"use client";

import { useUiV2 } from "@/lib/uiV2";

/**
 * Profile and Circuits are tab screens drawn by the shell's pager, so their routes return `null`. Under v5 they are pushed screens (no tab
 * bar, a Back button), so the route draws them itself. With the flag off this renders nothing, as before.
 */
export function PushedUnderV5({ children }: { children: React.ReactNode }) {
  return useUiV2() ? <>{children}</> : null;
}
