"use client";

import { Button, CircuitMark, MailIcon } from "@circuit/ui/v5";
import { useFeatures } from "@/data";
import { Legal } from "../../Legal";

type Props = {
  pending: boolean;
  googleError: string | null;
  onGoogle: () => void;
  onEmail: () => void;
  /** Dev and demo persona picker, passed in so the sign-in logic is reused as is. */
  personas: React.ReactNode;
};

/**
 * Welcome (Welcome.dc.html): the logo, one headline, Continue with Google (the one primary) and Continue with email. The kit's blurred
 * photo behind the logo is a soft glow of the accent here (no picture to ship). The promise under the headline only mentions the daily
 * introductions when that feature is on for this person.
 */
export function WelcomeV5({ pending, googleError, onGoogle, onEmail, personas }: Props) {
  const { on } = useFeatures();
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-3/5 opacity-25" style={{ background: "radial-gradient(ellipse at 40% 20%, var(--accent), transparent 65%)" }} />
      <div className="relative flex flex-1 flex-col items-center px-8 pt-28 text-center">
        <CircuitMark height={56} />
        <p className="mt-4 text-display leading-none">circuit</p>
        <h1 className="mt-10 text-display">Meet the people building near you.</h1>
        <p className="mt-3 text-body text-text-secondary">
          {on("daily_drop") ? "Three warm introductions a day, each through someone you both know." : "Warm introductions to people who need what you offer, each through someone you both know."}
        </p>
        <div className="w-full text-left">{personas}</div>
      </div>
      <div className="relative flex flex-col gap-2 px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-3">
        <Button variant="primary" disabled={pending} onClick={onGoogle} className="w-full">Continue with Google</Button>
        {googleError && <p role="alert" className="text-subhead text-danger">{googleError}</p>}
        <Button variant="secondary" icon={<MailIcon size={20} />} onClick={onEmail} className="w-full">Continue with email</Button>
        <div className="mt-2"><Legal /></div>
      </div>
    </main>
  );
}
