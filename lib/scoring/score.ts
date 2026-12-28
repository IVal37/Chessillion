import type { Tier } from "@/types/content";
import { MAX_DISTANCE, SCORING_CONFIGS, type ScoringConfig, type ScoringVersion } from "./config";

export function scoringConfig(version: string): ScoringConfig {
  if (!Object.hasOwn(SCORING_CONFIGS, version))
    throw new Error(`Unknown scoring version: ${version}`);
  return SCORING_CONFIGS[version as ScoringVersion];
}

export function tierForFrequency(share: number, config: ScoringConfig): Tier {
  if (!Number.isFinite(share) || share < 0 || share > 1) {
    throw new RangeError(`Frequency must be between 0 and 1, received ${share}`);
  }
  const match = config.tierFloors.find(({ minShare }) => share >= minShare);
  if (!match) throw new Error("Scoring config has no tier covering this frequency");
  return match.tier;
}

/** Points earned for a verdict. A null tier means incorrect or timed out. */
export function distanceForTier(tier: Tier | null, config: ScoringConfig): number {
  return tier === null ? 0 : config.distance[tier];
}

export function addDistance(total: number, earned: number): number {
  return Math.min(MAX_DISTANCE, Math.max(0, total) + Math.max(0, earned));
}
