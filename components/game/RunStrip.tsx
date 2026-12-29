import { PieceIcon } from "@/components/progression/PieceArt";
import { PIECE_LABEL } from "@/lib/game/pieces";
import { QUESTIONS_PER_CHALLENGE } from "@/lib/scoring/config";
import type { Tier } from "@/types/content";

/** The pieces earned so far today: one place per question, a dash for a miss. */
export function RunStrip({ tiers }: { tiers: (Tier | null)[] }) {
  return (
    <ol className="flex items-end gap-1.5 lg:gap-2" aria-label="Today so far" data-testid="run">
      {Array.from({ length: QUESTIONS_PER_CHALLENGE }, (_, i) => {
        const tier = tiers[i];
        return (
          <li key={i} className="grid size-8 place-items-end justify-center lg:size-12">
            <span className="sr-only">
              Question {i + 1}: {tier ? PIECE_LABEL[tier] : tier === null ? "missed" : "to come"}
            </span>
            {tier ? (
              <PieceIcon piece={tier} className="size-full" />
            ) : (
              <span
                aria-hidden
                className={`mb-0.5 block h-1 w-5 lg:w-7 ${tier === null ? "bg-[#ffc651]" : "bg-ivory/35"}`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
