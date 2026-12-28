import type { Tier } from "@/types/content";
import { MAX_DISTANCE } from "@/lib/scoring/config";
import { formatChallengeNumber } from "./daily";
import { formatPoints } from "./points";

/** Text presentation is forced on the pawn, which some systems would otherwise draw as an emoji. */
const GLYPH: Record<Tier, string> = {
  pawn: "\u265F\uFE0E",
  knight: "♞",
  bishop: "♝",
  rook: "♜",
  queen: "♛",
  king: "♚",
};
const MISS = "·";

/** A spoiler-free summary: the score, and one piece per question. */
export function shareText(result: { number: number; score: number; tiers: (Tier | null)[] }) {
  return [
    `Chessillion ${formatChallengeNumber(result.number)}`,
    `${formatPoints(result.score)}/${formatPoints(MAX_DISTANCE)}`,
    result.tiers.map((t) => (t ? GLYPH[t] : MISS)).join(" "),
  ].join("\n");
}
