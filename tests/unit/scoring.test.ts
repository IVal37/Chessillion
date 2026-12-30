import { describe, expect, it } from "vitest";
import { MAX_DISTANCE, SCORING_CONFIGS } from "@/lib/scoring/config";
import { addDistance, distanceForTier, scoringConfig, tierForFrequency } from "@/lib/scoring/score";
import {
  CURVE_STEPS,
  distributionFor,
  MIN_PLAYERS,
  MODEL,
  scorePosition,
} from "@/lib/game/distribution";

const config = SCORING_CONFIGS.v1;

describe("rarity tiers", () => {
  it.each([
    [1, "pawn"],
    [0.3, "pawn"],
    [0.29999, "knight"],
    [0.15, "knight"],
    [0.14999, "bishop"],
    [0.05, "bishop"],
    [0.04999, "rook"],
    [0.01, "rook"],
    [0.00999, "queen"],
    [0.001, "queen"],
    [0.00099, "king"],
    [0, "king"],
  ] as const)("a share of %f is %s", (share, tier) =>
    expect(tierForFrequency(share, config)).toBe(tier),
  );

  it.each([-0.01, 1.01, NaN, Infinity])("rejects an impossible share of %f", (share) => {
    expect(() => tierForFrequency(share, config)).toThrow(RangeError);
  });

  it("awards 10 to 100 points, and none for a miss", () => {
    const tiers = ["pawn", "knight", "bishop", "rook", "queen", "king"] as const;
    expect(tiers.map((t) => distanceForTier(t, config))).toEqual([10, 15, 30, 60, 85, 100]);
    expect(distanceForTier(null, config)).toBe(0);
  });

  it("refuses unknown scoring versions, including inherited object keys", () => {
    expect(() => scoringConfig("v999")).toThrow();
    expect(() => scoringConfig("toString")).toThrow();
  });

  it("never exceeds the maximum or moves backwards", () => {
    expect(addDistance(650, 100)).toBe(MAX_DISTANCE);
    expect(addDistance(10, -3)).toBe(10);
    expect([100, 100, 100, 100, 100, 100, 100].reduce(addDistance, 0)).toBe(MAX_DISTANCE);
  });
});

describe("score distribution", () => {
  const total = (values: number[]) => values.reduce((a, b) => a + b, 0);

  it("spreads scores evenly from one end of the chart to the other", () => {
    expect(scorePosition(0)).toBe(0);
    expect(scorePosition(MAX_DISTANCE)).toBe(1);
    expect(scorePosition(350)).toBe(0.5);
  });

  it("is an estimated bell curve until enough people have played", () => {
    const few = [{ score: MAX_DISTANCE, players: MIN_PLAYERS - 1 }];
    const { curve, beaten, estimated } = distributionFor(240, few);
    expect(estimated).toBe(true);
    expect(curve).toHaveLength(CURVE_STEPS + 1);
    expect(total(curve)).toBeCloseTo(1);
    expect(curve.indexOf(Math.max(...curve)) / CURVE_STEPS).toBeCloseTo(MODEL.mean, 2);
    expect(beaten).toBeGreaterThan(0.4);
    expect(beaten).toBeLessThan(0.55);
  });

  it("puts an ordinary day near the middle and a rare one near the top", () => {
    const beaten = (score: number) => distributionFor(score, []).beaten;
    expect(beaten(230)).toBeGreaterThan(0.4);
    expect(beaten(230)).toBeLessThan(0.55);
    expect(beaten(450)).toBeGreaterThan(0.95);
  });

  it("never falls as the score rises, and starts at nobody", () => {
    const beaten = [0, 10, 25, 60, 120, 170, 255, 400, MAX_DISTANCE].map(
      (s) => distributionFor(s, []).beaten,
    );
    expect(beaten[0]).toBe(0);
    expect(beaten).toEqual(beaten.toSorted((a, b) => a - b));
    expect(beaten.at(-1)).toBeLessThan(1);
  });

  it("switches to real scores, counting only players who scored less", () => {
    const counts = [
      { score: 50, players: 50 },
      { score: 120, players: 30 },
      { score: 300, players: 21 },
    ];
    const { curve, beaten, estimated } = distributionFor(120, counts);
    expect(estimated).toBe(false);
    expect(beaten).toBe(0.5);
    expect(total(curve)).toBeCloseTo(1);
    expect(curve.indexOf(Math.max(...curve)) / CURVE_STEPS).toBeCloseTo(scorePosition(50), 1);
  });
});
