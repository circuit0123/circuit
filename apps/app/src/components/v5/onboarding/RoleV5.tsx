"use client";

import { Button, CheckIcon, JobsIcon, ProfileIcon, VouchIcon, HomeIcon } from "@circuit/ui/v5";
import { useState } from "react";
import type { Flow, RoleChoice } from "@/data";
import { OnboardingStep as Step } from "../../onboarding/OnboardingStep";

/** The kit's one-line promise under each role. A role it doesn't draw (Invest, Partner) gets the line from the flow's own label. */
const DRAWN: Partial<Record<RoleChoice, { title: string; line: string; icon: React.ReactNode }>> = {
  student: { title: "Student", line: "Find startups that want your skills", icon: <ProfileIcon size={22} /> },
  founder: { title: "Founder", line: "Find help, hires and first users", icon: <JobsIcon size={22} /> },
  mentor: { title: "Mentor", line: "Help founders who need what you know", icon: <VouchIcon size={22} /> },
  partner: { title: "E-cell or incubator", line: "Run your community on Circuit", icon: <HomeIcon size={22} /> },
};

/** Role (Role.dc.html): radio cards, then Continue. A row whose feature is off isn't listed (`flow.roles`). */
export function RoleV5({ flow }: { flow: Flow }) {
  const saved = flow.answers.role?.choice as RoleChoice | undefined;
  const [choice, setChoice] = useState<RoleChoice | undefined>(saved);
  return (
    <Step
      title="What brings you here?"
      subhead="This shapes who we introduce you to. You can change it later."
      progress={flow.progress}
      onBack={flow.canGoBack ? flow.back : undefined}
      footer={
        <>
          {flow.error && <p role="alert" className="text-subhead text-danger">{flow.error}</p>}
          <Button variant="primary" className="w-full" disabled={flow.saving || !choice} onClick={() => choice && void flow.actions.role(choice)}>Continue</Button>
        </>
      }
    >
      <div role="radiogroup" aria-label="Your role" className="flex flex-col gap-2">
        {flow.roles.map((r) => {
          const d = DRAWN[r.choice] ?? { title: r.label, line: "", icon: <ProfileIcon size={22} /> };
          const on = choice === r.choice;
          return (
            <button
              key={r.choice}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setChoice(r.choice)}
              className={`tap duration-fast flex min-h-18 w-full items-center gap-3 rounded-md border px-4 py-3 text-left ${on ? "border-accent bg-accent-soft" : "border-border bg-surface"}`}
            >
              <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-tile bg-white/6">{d.icon}</span>
              <span className="flex-1">
                <span className="block text-headline">{d.title}</span>
                {d.line && <span className="block text-subhead text-text-secondary">{d.line}</span>}
              </span>
              {on ? (
                <span aria-hidden className="flex size-5.5 items-center justify-center rounded-full bg-accent text-on-accent"><CheckIcon size={14} strokeWidth={2.6} /></span>
              ) : (
                <span aria-hidden className="size-5.5 rounded-full border-2 border-icon-muted" />
              )}
            </button>
          );
        })}
      </div>
    </Step>
  );
}
