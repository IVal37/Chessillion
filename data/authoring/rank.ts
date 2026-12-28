import type { Tier } from "../../types/content";
import type { AnswerLine } from "./types";

/**
 * How a best-known-first list is split into pieces: the share of the list, and the most answers,
 * that may sit at or above each piece. The rest are queens, and the very last few are kings.
 */
const CUTS: [Tier, share: number, most: number][] = [
  ["pawn", 0.1, 3],
  ["knight", 0.25, 8],
  ["bishop", 0.45, 16],
  ["rook", 0.7, 34],
];
const SHORT: Tier[] = ["pawn", "knight", "bishop", "rook", "queen"];

/** The piece for the answer at `index` of a list of `size`, ordered from best known to least. */
export function tierForRank(index: number, size: number): Tier {
  if (size <= SHORT.length) return SHORT[index]!;
  const kings = Math.min(8, Math.max(1, Math.floor(size * 0.08)));
  if (index >= size - kings) return "king";
  let floor = 0;
  for (const [tier, share, most] of CUTS) {
    floor = Math.max(floor + 1, Math.min(most, Math.round(size * share)));
    if (index < floor) return tier;
  }
  return "queen";
}

/** Splits a best-known-first list into pieces. Order is preserved inside each piece. */
export function rank(lines: AnswerLine[]): Partial<Record<Tier, AnswerLine[]>> {
  const tiers: Partial<Record<Tier, AnswerLine[]>> = {};
  lines.forEach((line, i) => (tiers[tierForRank(i, lines.length)] ??= []).push(line));
  return tiers;
}

/** Reads a compact list: one answer per line or semicolon, aliases after a bar. */
export const list = (text: string): AnswerLine[] =>
  text
    .split(/[;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
