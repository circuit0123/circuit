"use client";

import { Avatar, BottomBar, Button, Sheet, TextArea } from "@circuit/ui/v5";
import { Skeleton, firstName, useToast } from "@circuit/ui";
import { useState } from "react";
import { IntroError, introFailureText, useIntroCapacity, useIntroPath, useMe, useRequestIntro, type IntroFailure } from "@/data";

type Target = { id: number; name: string; /** From the Daily Drop: the swipe is recorded with the intro. */ fromDrop?: boolean };

/**
 * The Ask sheet (AskSheet.dc.html) for v5. Same hooks, failure sentences and toast as the old sheet (home/IntroSheet.tsx), in the kit's
 * layout, plus an optional note for whoever is asked first (up to 500 characters; nothing is pre-filled). The kit's "Share my profile"
 * switch is left out: the request has no such setting.
 */
export function AskSheetV5({ open, onClose }: { open: { target: Target; onSent?: () => void } | null; onClose: () => void }) {
  const target = open?.target;
  const path = useIntroPath(target?.id ?? null);
  const send = useRequestIntro();
  const capacity = useIntroCapacity(!!target);
  const me = useMe().data;
  const toast = useToast();
  const [note, setNote] = useState("");
  const name = target ? firstName(target.name) : "";

  // What the sheet says. Errors from sending win over what the path said; "used up already" is said before Send.
  const sendFailure = send.error instanceof IntroError ? send.error.failure : send.isError ? "failed" : null;
  const pathFailure: IntroFailure | null = path.isError ? (path.error instanceof IntroError ? path.error.failure : "failed") : null;
  const cap = capacity.data;
  const capFailure: IntroFailure | null = cap && !cap.allowed ? "under_18" : cap && cap.left === 0 ? "weekly_limit" : null;
  const failure = sendFailure ?? pathFailure ?? capFailure;
  const blocked = failure !== null && failure !== "failed";
  const via = path.data?.via;
  const asked = via ? firstName(via.name) : name;

  const close = () => { send.reset(); setNote(""); onClose(); };
  const submit = () => {
    if (!target) return;
    send.mutate({ id: target.id, fromDrop: target.fromDrop, message: note.trim() }, {
      onSuccess: () => {
        const sent = open?.onSent;
        send.reset();
        setNote("");
        onClose();
        toast({ text: "Intro requested. We'll tell you when they reply." });
        sent?.();
      },
    });
  };

  return (
    <Sheet open={!!open} onClose={close} title={target ? (via ? `Ask ${asked}` : `Intro to ${name}`) : "Intro"}>
      {target && (
        <div className="pb-4">
          <div className="mt-3 flex items-center justify-center gap-2.5">
            <Avatar id={me?.id ?? 0} name={me?.name ?? ""} src={me?.photo ?? null} size={44} />
            <svg width={64} height={22} viewBox="0 0 64 22" aria-hidden className="text-accent"><path d="M2 18C2 2 62 2 62 18" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeDasharray="3 4" /><circle cx="32" cy="6" r="3" fill="currentColor" /></svg>
            <Avatar id={target.id} name={target.name} size={44} />
          </div>
          {path.isPending ? (
            <div aria-hidden className="mt-3"><Skeleton className="mx-auto h-4 w-4/5" /></div>
          ) : !pathFailure ? (
            <p className="mt-3 text-center text-subhead text-text-secondary">
              {via ? `${asked} sees your note first. ${name} only hears about it if ${asked} says yes.` : `${name} sees your note and can say yes or no.`} A request stays open for 7 days.
            </p>
          ) : null}
          {!blocked && <TextArea className="mt-4" label={`Your note to ${asked}`} hint="Optional. Up to 500 characters." rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />}
          {failure && <p role="alert" className="mt-3 text-body text-danger">{introFailureText(failure, name)}{failure === "weekly_limit" && cap?.nextFreesAt && !sendFailure ? ` The next one frees up on ${new Date(cap.nextFreesAt).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}.` : ""}</p>}
          {!failure && cap && cap.allowed && cap.left > 0 && <p className="mt-3 text-subhead text-text-secondary">{cap.left === 1 ? "1 intro left this week." : `${cap.left} intros left this week.`}</p>}
          <BottomBar flat className="mt-2">
            {blocked
              ? <Button variant="secondary" className="w-full" onClick={close}>Close</Button>
              : <Button className="w-full" disabled={path.isPending || !!pathFailure || send.isPending} onClick={submit}>{send.isPending ? "Sending" : "Send request"}</Button>}
          </BottomBar>
        </div>
      )}
    </Sheet>
  );
}
