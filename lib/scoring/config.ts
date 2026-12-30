import type { Tier } from "@/types/content";

export type ScoringConfig = {
  /** Checked in order; the first tier whose floor is met wins. Shares are 0..1. */
  tierFloors: readonly { tier: Tier; minShare: number }[];
  distance: Readonly<Record<Tier, number>>;
};

/**
 * Every published challenge records the scoring version it was frozen with. To change the rules,
 * add a new entry and point CURRENT_SCORING_VERSION at it. Never edit a version that has been used.
 */
export const SCORING_CONFIGS = {
  v1: {
    tierFloors: [
      { tier: "pawn", minShare: 0.3 },
      { tier: "knight", minShare: 0.15 },
      { tier: "bishop", minShare: 0.05 },
      { tier: "rook", minShare: 0.01 },
      { tier: "queen", minShare: 0.001 },
      { tier: "king", minShare: 0 },
    ],
    distance: { pawn: 10, knight: 15, bishop: 30, rook: 60, queen: 85, king: 100 },
  },
} as const satisfies Record<string, ScoringConfig>;

export type ScoringVersion = keyof typeof SCORING_CONFIGS;
export const CURRENT_SCORING_VERSION: ScoringVersion = "v1";

export const QUESTIONS_PER_CHALLENGE = 7;
export const QUESTION_SECONDS = 40;
/** Fewer than this leaves too little to think of, and too little to be rare. */
export const MIN_ANSWERS = 10;
/** The days that were played before MIN_ANSWERS. They run once, and the rest repeat without them. */
export const PLAYED_ONCE = 2;
/** Seven kings. The database checks the same limit. */
export const MAX_DISTANCE = 700;

/** Absorbs network latency on a submission sent before the visible clock reached zero. */
export const SUBMISSION_GRACE_MS = 1_500;

/** Reference games a position needs before its frequencies may decide rarity. */
export const MIN_REFERENCE_GAMES = 1_000;
