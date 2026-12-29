"use client";

import type { RevealedAttempt } from "@/lib/game/contracts";
import { PIECE_LABEL } from "@/lib/game/pieces";

export const MISS_LABEL = {
  answered: "Wrong",
  timeout: "Out of time",
} as const;

/** The verdict over the board. The piece is named only once the climb has shown it. */
export function Reveal({ attempt, landed }: { attempt: RevealedAttempt; landed: boolean }) {
  const { tier, status, submitted, canonical } = attempt;
  const headline = (tier && canonical) || MISS_LABEL[status];
  // Long names shrink so that they never reach the board.
  const size =
    headline.length > 30
      ? "text-2xl lg:text-3xl"
      : headline.length > 16
        ? "text-3xl lg:text-[2.6rem]"
        : "text-[2.35rem] sm:text-5xl lg:text-6xl";
  return (
    <div className="pixel-shadow" data-testid="reveal" data-tier={tier ?? "miss"} role="status">
      <p className={`font-display leading-[1.08] break-words ${size}`}>{headline}</p>
      <p className="mt-2 min-h-9 font-display text-3xl leading-tight lg:text-4xl">
        {tier
          ? landed && <strong className="font-normal text-[#ffc651]">{PIECE_LABEL[tier]}</strong>
          : submitted && <s className="text-ivory/75 decoration-1">{submitted}</s>}
      </p>
    </div>
  );
}
