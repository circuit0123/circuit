"use client";

import { useEffect, useId, useRef } from "react";

/**
 * Sheet (COMPONENTS.md): slides up from the bottom over a 60% black dim, top corners radius `xl`, a 36×5 grab handle. The header has Cancel
 * on the left and the title centred. It holds one primary action, with the trust copy above it (use BottomBar for that).
 * Built on the native <dialog> and showModal(), so the browser gives us Escape, an inert page behind and focus going back to whatever
 * opened it. A native modal still lets Tab walk out to the browser's own controls, so Tab and Shift+Tab wrap at the ends here.
 * Escape, Cancel and a tap on the dim all call `onClose`; the parent owns `open`.
 */
const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

function wrapTab(e: React.KeyboardEvent<HTMLDialogElement>) {
  if (e.key !== "Tab") return;
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
  if (items.length === 0) return;
  const first = items[0];
  const last = items[items.length - 1];
  const now = document.activeElement;
  if (e.shiftKey && (now === first || now === e.currentTarget)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && now === last) { e.preventDefault(); first.focus(); }
}

export function Sheet({ open, onClose, title, children, cancelLabel = "Cancel", right }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; cancelLabel?: string; right?: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={wrapTab}
      className="sheet-v5 m-0 mx-auto mt-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-xl border-0 bg-surface p-0 text-text"
    >
      <div className="px-4 pb-[env(safe-area-inset-bottom)] pt-2">
        <span aria-hidden className="mx-auto block h-1.25 w-9 rounded-full bg-white/20" />
        <div className="mt-2 grid grid-cols-[4.5rem_minmax(0,1fr)_4.5rem] items-center">
          <button type="button" onClick={onClose} className="tap duration-fast hit-44 flex h-11 items-center self-start text-callout text-text-secondary">{cancelLabel}</button>
          <h2 id={titleId} className="text-center text-headline">{title}</h2>
          <div className="justify-self-end">{right}</div>
        </div>
        {children}
      </div>
    </dialog>
  );
}
