"use client";

import type { Ref } from "react";
import { ProgressionBoard } from "@/components/progression/ProgressionBoard";
import type { Progression } from "@/components/progression/useProgression";
import type { RevealedAttempt } from "@/lib/game/contracts";
import type { Tier } from "@/types/content";
import { GameHeader } from "./GameHeader";
import { Reveal } from "./Reveal";
import { RunStrip } from "./RunStrip";
import { Score } from "./Score";

/** The second half of a turn: nothing but the board, and the pawn climbing to its rarity. */
export function Stage({
  attempt,
  progression,
  total,
  earned,
  landed,
  ready,
  isLast,
  onNext,
  buttonRef,
}: {
  attempt: RevealedAttempt;
  progression: Progression;
  /** The score with this attempt already counted. */
  total: number;
  earned: (Tier | null)[];
  /** The climb is over. */
  landed: boolean;
  /** The next question may be opened. */
  ready: boolean;
  isLast: boolean;
  onNext: () => void;
  buttonRef: Ref<HTMLButtonElement>;
}) {
  return (
    <div className="stage-page relative flex min-h-dvh flex-1 flex-col overflow-hidden text-ivory">
      <ProgressionBoard
        progression={progression}
        className="absolute inset-0 pt-64 pb-20 sm:pt-52 lg:pt-16 lg:pr-4 lg:pb-6 lg:pl-[22%]"
      />
      <GameHeader />
      {/* The board runs from the lower left to the upper right, so this corner stays clear. */}
      <main className="relative flex flex-1 flex-col items-start px-4 pt-3 pb-8 sm:px-8 lg:px-12 lg:pt-6">
        <Score before={total - attempt.distance} earned={attempt.distance} landed={landed} />
        <div className="mt-3 lg:mt-5">
          <RunStrip tiers={earned} />
        </div>
        <section
          aria-label="Result"
          className="flex w-full flex-1 flex-col items-start pt-4 lg:max-w-xs lg:pt-8 xl:max-w-sm"
        >
          <Reveal attempt={attempt} landed={landed} />
          <button
            ref={buttonRef}
            type="button"
            className={`btn btn-gold mt-auto min-w-44 max-sm:w-full lg:mt-8 ${landed ? "" : "invisible"}`}
            disabled={!ready}
            onClick={onNext}
          >
            {isLast ? "See your results" : "Next question"}
          </button>
        </section>
      </main>
    </div>
  );
}
