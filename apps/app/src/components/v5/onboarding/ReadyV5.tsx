"use client";

import { DropCardFace, Skeleton } from "@circuit/ui";
import { Button, CircuitMark } from "@circuit/ui/v5";
import { useRouter } from "next/navigation";
import { type Flow, useDailyDrop, useFeatures } from "@/data";
import { OnboardingStep as Step } from "../../onboarding/OnboardingStep";

/** The last screen: the first person in today's drop if there is one. The drop never blocks finishing: no drop yet just means "tomorrow". */
export function ReadyV5({ flow }: { flow: Flow }) {
  const router = useRouter();
  const drop = useDailyDrop();
  const { on } = useFeatures();
  const card = drop.data?.cards.find((c) => !c.answered);
  const loading = drop.isPending;
  const finish = async () => { if (await flow.actions.finish()) router.replace("/"); };
  return (
    <Step
      lead={<CircuitMark height={56} />}
      title="You're on the circuit."
      subhead={card || loading ? "Here's the first person in today's drop." : on("daily_drop") ? "Your first introductions arrive tomorrow at 8:00 AM." : "Your first introductions are on their way."}
      progress={1}
      footer={
        <>
          {flow.error && <p role="alert" className="text-subhead text-danger">{flow.error}</p>}
          <Button variant="primary" className="w-full" disabled={flow.saving} onClick={() => void finish()}>Finish</Button>
        </>
      }
    >
      {loading ? <Skeleton className="h-40 rounded-card" /> : card ? <article aria-label="First in today's drop" className="overflow-hidden rounded-card bg-surface"><DropCardFace card={card} compact /></article> : null}
    </Step>
  );
}
