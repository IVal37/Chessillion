import { MAX_DISTANCE } from "@/lib/scoring/config";

/** Below this many finished games, a real distribution is too noisy to be worth showing. */
export const MIN_PLAYERS = 100;

/** Where a score sits on the chart, 0..1. */
export const scorePosition = (score: number) => score / MAX_DISTANCE;

/**
 * The stand-in until enough people have played: a normal curve over the possible scores, set by hand
 * because the simulated players of `npm run scores:estimate` score far lower than real testers. It is
 * a guess, so everything derived from it is flagged `estimated`.
 */
export const MODEL = { mean: scorePosition(240), sd: scorePosition(100) };
/** How far each real score is smoothed when drawn. */
const SMOOTHING = scorePosition(12);
/** The curve is drawn every five points, the smallest difference between two scores. */
export const CURVE_STEPS = MAX_DISTANCE / 5;

export type Distribution = {
  /** Height of the curve at evenly spaced positions from 0 to 1. Adds up to 1. */
  curve: number[];
  /** Share of players with a lower score, 0..1. */
  beaten: number;
  estimated: boolean;
};

const POSITIONS = Array.from({ length: CURVE_STEPS + 1 }, (_, i) => i / CURVE_STEPS);
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const normalise = (values: number[]) => {
  const total = sum(values);
  return values.map((v) => v / total);
};
const bell = (x: number, sd: number) => Math.exp(-(x * x) / (2 * sd * sd));

/** `counts` holds how many finished games ended on each score, this player's own included. */
export function distributionFor(
  score: number,
  counts: { score: number; players: number }[],
): Distribution {
  const players = sum(counts.map((c) => c.players));
  if (players < MIN_PLAYERS) {
    const curve = normalise(POSITIONS.map((p) => bell(p - MODEL.mean, MODEL.sd)));
    const beaten = sum(curve.filter((_, i) => POSITIONS[i]! < scorePosition(score)));
    return { curve, beaten, estimated: true };
  }
  const below = sum(counts.filter((c) => c.score < score).map((c) => c.players));
  return {
    // Smoothed for drawing only. The percentile always uses the exact counts.
    curve: normalise(
      POSITIONS.map((p) =>
        sum(counts.map((c) => c.players * bell(p - scorePosition(c.score), SMOOTHING))),
      ),
    ),
    beaten: below / (players - 1),
    estimated: false,
  };
}
