"use client";

import { BackIcon, BottomBar, Button, CodeField, IconButton, LockIcon } from "@circuit/ui/v5";

type Props = {
  code: string;
  onCode: (v: string) => void;
  error: string | null;
  ready: boolean;
  pending: boolean;
  /** How many more characters before Continue works. */
  missing: number;
  onSubmit: () => void;
  onWaitlist: () => void;
  onBack: () => void;
};

/**
 * Invite code (Invite.dc.html): a labelled mono field, one quiet line under it ("2 more characters", or what went wrong), Continue and
 * "No code? Join the waitlist". No progress bar: this gate comes before the sign-up steps, so their count isn't known yet.
 * The redeem logic and the error sentences stay in Invite.tsx.
 */
export function CodeV5({ code, onCode, error, ready, pending, missing, onSubmit, onWaitlist, onBack }: Props) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="flex min-h-14 items-center px-3 pt-[env(safe-area-inset-top)]">
        <IconButton label="Back" onClick={onBack}><BackIcon size={22} /></IconButton>
      </header>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="mx-4 mt-8 flex-1">
        <h1 className="text-display">Got an invite code?</h1>
        <p className="mt-2 text-callout text-text-secondary">Circuit is invite-only while we start in Chennai. Codes come from a friend, a mentor or your college.</p>
        <CodeField className="mt-6" label="Invite code" value={code} onChange={(e) => onCode(e.target.value)} placeholder="Your code" autoFocus error={error ?? undefined} />
        {!error && missing > 0 && (
          <p role="status" className="mt-2 flex items-center gap-1.5 text-subhead text-text-secondary"><LockIcon size={16} />{missing} more character{missing === 1 ? "" : "s"}</p>
        )}
        <button type="submit" hidden />
      </form>
      <BottomBar>
        <Button variant="primary" className="w-full" disabled={!ready || pending} onClick={onSubmit}>Continue</Button>
        <button type="button" onClick={onWaitlist} className="tap duration-fast hit-44 mt-3 block h-11 w-full text-center text-callout text-text-secondary">No code? Join the waitlist</button>
      </BottomBar>
    </main>
  );
}
