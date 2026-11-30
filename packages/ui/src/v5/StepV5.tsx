"use client";

import { cx } from "../cx";
import { useEdgeSwipeBack } from "../Step";
import { BottomBar } from "./BottomBar";
import { BackIcon } from "./icons";
import { IconButton } from "./IconButton";

/**
 * One onboarding step (Role.dc.html, Invite.dc.html): a 44px back button (and Skip on optional steps), the segmented progress bar, a 28px
 * title with a quiet subhead, the one thing to answer, then the bottom bar with the one primary button. `steps` is where the person is
 * ("Step 2 of 5"); leave it out where the length isn't known (the invite gate, the email and code screens). A centred 440px column on desktop.
 */
export function StepV5({ title, subhead, steps, onBack, onSkip, lead, footer, children, className }: {
  title: string;
  subhead?: string;
  steps?: { n: number; total: number };
  onBack?: () => void;
  onSkip?: () => void;
  lead?: React.ReactNode;
  footer?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const ref = useEdgeSwipeBack(onBack);
  return (
    <main ref={ref} className="mx-auto flex min-h-dvh w-full max-w-md flex-col lg:justify-center lg:pb-12">
      <header className="flex min-h-14 items-center justify-between px-3 pt-[env(safe-area-inset-top)]">
        {onBack ? <IconButton label="Back" onClick={onBack}><BackIcon size={22} /></IconButton> : <span className="size-11" aria-hidden />}
        {onSkip && <button type="button" onClick={onSkip} className="tap duration-fast hit-44 flex h-11 items-center px-2 text-callout font-medium text-text-secondary">Skip</button>}
      </header>
      {steps && steps.total > 0 && (
        <div className="mx-4 mt-1">
          <div role="progressbar" aria-label={`Step ${steps.n} of ${steps.total}`} aria-valuemin={1} aria-valuemax={steps.total} aria-valuenow={steps.n} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.total}, minmax(0, 1fr))` }}>
            {Array.from({ length: steps.total }, (_, i) => <span key={i} className={cx("h-1 rounded-sm", i < steps.n ? "bg-accent" : "bg-border")} />)}
          </div>
        </div>
      )}
      <div className="mx-4 mt-8">
        {lead && <div className="mb-6">{lead}</div>}
        <h1 className="text-display">{title}</h1>
        {subhead && <p className="mt-2 text-callout text-text-secondary">{subhead}</p>}
      </div>
      <div className={cx("mx-4 mt-6 flex-1 lg:flex-none", className)}>{children}</div>
      {footer && <BottomBar className="lg:static lg:mt-8"><div className="flex flex-col gap-2">{footer}</div></BottomBar>}
    </main>
  );
}
