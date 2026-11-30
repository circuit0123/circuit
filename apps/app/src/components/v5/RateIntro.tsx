"use client";

import { useToast } from "@circuit/ui";
import { Star } from "lucide-react";
import { useState } from "react";
import { introAnswerProblem, useRateIntro } from "@/data";

/**
 * "How helpful was meeting Farhan?" (1 to 5), under an accepted intro the viewer asked for. Only the person who asked can rate, once; the
 * rating is what teaches the matching which intros were worth it. A rated intro shows the stars filled and cannot be changed.
 */
export function RateIntro({ id, name, rating }: { id: number; name: string; rating: number | null }) {
  const rate = useRateIntro();
  const toast = useToast();
  const [picked, setPicked] = useState<number | null>(null);
  const shown = rating ?? picked;
  const label = `intro-rate-${id}`;
  return (
    <div className="px-4 pb-3">
      <p id={label} className="text-subhead text-text-secondary">{rating ? "You rated this intro." : `How helpful was meeting ${name}?`}</p>
      <div role="radiogroup" aria-labelledby={label} className="-ml-2 flex" data-no-swipe>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={shown === n}
            aria-label={`${n} out of 5`}
            disabled={rate.isPending || rating !== null}
            onClick={() => {
              setPicked(n);
              rate.mutate({ id, rating: n }, {
                onSuccess: () => toast({ text: "Thanks for rating." }),
                onError: (e) => { setPicked(null); toast({ text: introAnswerProblem(e), tone: "error" }); },
              });
            }}
            className="tap duration-fast flex size-11 items-center justify-center rounded-full text-text"
          >
            <Star size={24} strokeWidth={1.75} aria-hidden fill={shown !== null && n <= shown ? "currentColor" : "none"} />
          </button>
        ))}
      </div>
    </div>
  );
}
