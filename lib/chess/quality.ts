import type { EngineScore } from "@/types/content";

/** Beyond this, a position is simply winning or lost and centipawn differences stop mattering. */
const DECISIVE_CP = 600;

/**
 * Whether a move keeps enough of the position's value. Both scores are from the side to move's
 * point of view, before the move is played.
 */
export function isQualityMove(best: EngineScore, played: EngineScore, maxLossCp: number): boolean {
  // Best play forces mate: another forced mate, or a decisive advantage, is still strong.
  if (best.mate !== null && best.mate > 0) {
    return (played.mate !== null && played.mate > 0) || (played.cp ?? -Infinity) >= DECISIVE_CP;
  }
  // Every move gets mated: only the longest resistance qualifies.
  if (best.mate !== null) return played.mate !== null && played.mate <= best.mate;
  if (played.mate !== null) return played.mate > 0;
  if (best.cp === null || played.cp === null) return false;
  // Still decisively winning, whatever the nominal loss.
  if (best.cp >= DECISIVE_CP && played.cp >= DECISIVE_CP) return true;
  return best.cp - played.cp <= maxLossCp;
}

export function bestScore(scores: EngineScore[]): EngineScore {
  const rank = (s: EngineScore) =>
    s.mate !== null ? (s.mate > 0 ? 1e6 - s.mate : -1e6 - s.mate) : (s.cp ?? -Infinity);
  const best = scores.toSorted((a, b) => rank(b) - rank(a))[0];
  if (!best) throw new Error("No evaluations supplied");
  return best;
}
