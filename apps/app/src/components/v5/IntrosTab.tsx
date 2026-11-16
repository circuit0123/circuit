"use client";

import { useIntrosWaiting, useMe } from "@/data";
import { HomeHeader } from "./HomeHeader";

/**
 * The Intros tab. Phase 2 draws the tab and its header with what is already true: how many intros wait for you. The Today, Sent and
 * Connected lists come in Phase 4; nothing is invented here.
 */
export function IntrosTab() {
  const waiting = useIntrosWaiting();
  const minor = useMe().data?.isMinor;
  return (
    <div className="bg-bg text-text">
      <HomeHeader />
      <h1 className="enter mx-4 mt-3 text-title1">Intros</h1>
      <p className="mx-4 mt-1 text-subhead text-text-secondary">
        {minor
          ? "Introductions aren't available on accounts under 18."
          : waiting > 0
            ? `${waiting} ${waiting === 1 ? "introduction is" : "introductions are"} waiting for your answer.`
            : "Nothing is waiting for your answer."}
      </p>
    </div>
  );
}
