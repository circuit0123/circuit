"use client";

import { Step } from "@circuit/ui";
import { StepV5 } from "@circuit/ui/v5";
import { createContext, useContext } from "react";
import { useUiV2 } from "@/lib/uiV2";

/** "Step 2 of 5", set once by Onboarding so every screen under it can draw the v5 progress bar without being told. */
export const StepCount = createContext<{ n: number; total: number } | null>(null);

/**
 * The sign-up screens' frame. Classic: the shared `Step` (thin progress bar). v5: `StepV5` (back button, segmented bar, bottom bar).
 * A screen outside the counted flow (the email and code screens, the invite gate) passes no `progress` and gets no bar.
 */
export function OnboardingStep(props: React.ComponentProps<typeof Step>) {
  const v2 = useUiV2();
  const count = useContext(StepCount);
  if (!v2) return <Step {...props} />;
  const { progress, ...rest } = props;
  return <StepV5 {...rest} steps={progress !== undefined ? (count ?? undefined) : undefined} />;
}
