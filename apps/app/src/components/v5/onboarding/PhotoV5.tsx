"use client";

import { Avatar, Button, CameraIcon } from "@circuit/ui/v5";
import { useEffect, useRef, useState } from "react";
import { type Flow, photoProblem, useMe } from "@/data";
import { OnboardingStep as Step } from "../../onboarding/OnboardingStep";

/**
 * Photo (Photo.dc.html): a big round "Add profile photo" button, then Continue; Skip is in the header. The kit also draws a cover image
 * and a "Pick a cover" grid: members have no cover field (no backend), so only the photo is here.
 */
export function PhotoV5({ flow }: { flow: Flow }) {
  const me = useMe().data;
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const choose = (f: File | undefined) => {
    if (!f) return;
    const why = photoProblem(f);
    setProblem(why);
    if (why) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  return (
    <Step
      title="Add a face"
      subhead="People say yes to intros when they can see who they're meeting."
      progress={flow.progress}
      onBack={flow.canGoBack ? flow.back : undefined}
      onSkip={flow.saving ? undefined : () => void flow.actions.photo(null)}
      footer={
        <>
          {(problem || flow.error) && <p role="alert" className="text-subhead text-danger">{problem ?? flow.error}</p>}
          <Button variant="primary" className="w-full" disabled={flow.saving || !file} onClick={() => void flow.actions.photo(file)}>Continue</Button>
        </>
      }
    >
      <div className="flex justify-center pt-6">
        <button type="button" onClick={() => input.current?.click()} aria-label={file ? "Choose a different photo" : "Add profile photo"} className="tap duration-fast relative rounded-full">
          <Avatar id={me?.id ?? 0} name={me?.name || "You"} src={preview ?? undefined} size={80} />
          <span aria-hidden className="absolute -bottom-1 -right-1 flex size-9 items-center justify-center rounded-full border-2 border-bg bg-surface-3 text-text"><CameraIcon size={18} /></span>
        </button>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Photo file" hidden onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
    </Step>
  );
}
