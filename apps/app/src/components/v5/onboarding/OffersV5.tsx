"use client";

import { Button, Chip, Field, PlusIcon, Sheet } from "@circuit/ui/v5";
import { ErrorState, Skeleton } from "@circuit/ui";
import { useMemo, useState } from "react";
import { LIMITS, type Flow, useCapabilities } from "@/data";
import { OnboardingStep as Step } from "../../onboarding/OnboardingStep";

type Group = "offers" | "needs";
const COPY: Record<Group, { heading: string; noun: string; limit: number }> = {
  offers: { heading: "I can help with", noun: "skill", limit: LIMITS.offers },
  needs: { heading: "I'm looking for", noun: "need", limit: LIMITS.needs },
};

/**
 * Offers and needs (Offers.dc.html): both lists on one screen, one Continue. What the AI read from the bio starts chosen; tap to remove or
 * add back, "Add" searches the whole fixed list. Each group has its own limit (5 and 3) and needs at least one. The kit's "Upload your
 * resume" row isn't here: the bio step before this one already feeds the suggestions.
 */
export function OffersV5({ flow }: { flow: Flow }) {
  const caps = useCapabilities();
  const names = useMemo(() => new Map((caps.data ?? []).map((c) => [c.slug, c.name])), [caps.data]);
  const savedOffers = flow.answers.offers?.slugs as string[] | undefined;
  const savedNeeds = flow.answers.needs?.slugs as string[] | undefined;
  const start: Record<Group, string[]> = {
    offers: savedOffers ?? flow.suggestions.offers.slice(0, LIMITS.offers),
    needs: savedNeeds ?? flow.suggestions.needs.slice(0, LIMITS.needs),
  };
  // Everything that has a chip on screen, in order: the AI's picks, what was saved before, anything added from the sheet.
  const [shown, setShown] = useState<Record<Group, string[]>>(() => ({
    offers: [...new Set([...flow.suggestions.offers, ...start.offers])],
    needs: [...new Set([...flow.suggestions.needs, ...start.needs])],
  }));
  const [chosen, setChosen] = useState<Record<Group, string[]>>(start);
  const [adding, setAdding] = useState<Group | null>(null);
  const [query, setQuery] = useState("");
  const [note, setNote] = useState<string | null>(null);

  const picked = (g: Group) => chosen[g].filter((s) => names.has(s));
  const full = (g: Group) => picked(g).length >= COPY[g].limit;
  const tooMany = (g: Group) => `Up to ${COPY[g].limit}. Remove one to add another.`;

  const toggle = (g: Group, slug: string) => {
    setNote(null);
    if (chosen[g].includes(slug)) { setChosen({ ...chosen, [g]: chosen[g].filter((s) => s !== slug) }); return; }
    if (full(g)) { setNote(tooMany(g)); return; }
    setChosen({ ...chosen, [g]: [...chosen[g], slug] });
  };
  const add = (g: Group, slug: string) => {
    setShown({ ...shown, [g]: [...shown[g], slug] });
    setChosen({ ...chosen, [g]: [...chosen[g], slug] });
    setNote(null);
    setAdding(null);
    setQuery("");
  };
  const submit = () => {
    if (picked("offers").length === 0 || picked("needs").length === 0) { setNote("Pick at least one in each."); return; }
    void flow.actions.offersAndNeeds(picked("offers"), picked("needs"));
  };

  const rest = adding ? (caps.data ?? []).filter((c) => !shown[adding].includes(c.slug) && (!query.trim() || c.name.toLowerCase().includes(query.trim().toLowerCase()))) : [];

  return (
    <Step
      title="What do you offer and need?"
      progress={flow.progress}
      onBack={flow.canGoBack ? flow.back : undefined}
      footer={
        <>
          {flow.error && <p role="alert" className="text-subhead text-danger">{flow.error}</p>}
          <Button variant="primary" className="w-full" disabled={flow.saving} onClick={submit}>Continue</Button>
        </>
      }
    >
      {caps.isError ? (
        <ErrorState text="Couldn't load the list." onRetry={() => void caps.refetch()} />
      ) : !caps.data ? (
        <div className="flex flex-wrap gap-2" aria-busy="true">{["w-24", "w-32", "w-20", "w-28"].map((w) => <Skeleton key={w} round className={`h-9 ${w}`} />)}</div>
      ) : (
        (["offers", "needs"] as const).map((g) => (
          <section key={g} aria-labelledby={`${g}-h`} className="mb-6">
            <h2 id={`${g}-h`} className="mb-2 text-headline">{COPY[g].heading}</h2>
            <div role="group" aria-labelledby={`${g}-h`} className="flex flex-wrap gap-2">
              {shown[g].filter((s) => names.has(s)).map((s) => <Chip key={s} label={names.get(s) ?? s} selected={picked(g).includes(s)} onToggle={() => toggle(g, s)} />)}
              <button
                type="button"
                onClick={() => (full(g) ? setNote(tooMany(g)) : setAdding(g))}
                className="tap duration-fast hit-44 flex h-9 items-center gap-1.5 rounded-full border border-dashed border-border px-3 text-subhead font-medium text-text-secondary"
              >
                <PlusIcon size={14} strokeWidth={2.4} />Add a {COPY[g].noun}
              </button>
            </div>
            <p className="mt-2 text-subhead text-text-tertiary">{picked(g).length} of {COPY[g].limit}</p>
          </section>
        ))
      )}
      {note && <p role="status" className="text-subhead text-text-secondary">{note}</p>}
      <Sheet open={adding !== null} onClose={() => { setAdding(null); setQuery(""); }} title={adding ? `Add a ${COPY[adding].noun}` : "Add"}>
        <Field label="Search" placeholder="Search the list" value={query} onChange={(e) => setQuery(e.target.value)} />
        <ul className="mt-2 pb-4">
          {rest.map((c) => (
            <li key={c.slug}><button type="button" onClick={() => adding && add(adding, c.slug)} className="tap duration-fast flex min-h-11 w-full items-center text-body">{c.name}</button></li>
          ))}
          {rest.length === 0 && <li className="py-4 text-body text-text-secondary">Nothing matches that.</li>}
        </ul>
      </Sheet>
    </Step>
  );
}
