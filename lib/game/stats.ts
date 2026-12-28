import { TIERS, type Tier } from "@/types/content";
import { addDays } from "./daily";

export type CompletedGame = { date: string; number: number; distance: number };

/**
 * `current` stays alive until a whole day is missed, so not having played yet today is fine. The
 * last game can even be dated after today, for a player who has since travelled west.
 */
export function computeStreaks(
  dates: string[],
  today: string,
): { current: number; longest: number } {
  const days = [...new Set(dates)].sort();
  let longest = 0;
  let run = 0;
  let previous: string | null = null;
  for (const day of days) {
    run = previous !== null && addDays(previous, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  const alive = previous !== null && previous >= addDays(today, -1);
  return { current: alive ? run : 0, longest };
}

export type PlayerStats = {
  gamesPlayed: number;
  currentStreak: number;
  longestStreak: number;
  averageDistance: number;
  personalBest: number;
  totalDistance: number;
  tiers: Record<Tier | "miss", number>;
  history: CompletedGame[];
};

export function computeStats(
  games: CompletedGame[],
  tiers: (Tier | null)[],
  today: string,
): PlayerStats {
  const total = games.reduce((sum, g) => sum + g.distance, 0);
  const streaks = computeStreaks(
    games.map((g) => g.date),
    today,
  );
  const tierCounts = Object.fromEntries(
    [...TIERS, "miss"].map((t) => [t, 0]),
  ) as PlayerStats["tiers"];
  for (const tier of tiers) tierCounts[tier ?? "miss"]++;
  return {
    gamesPlayed: games.length,
    currentStreak: streaks.current,
    longestStreak: streaks.longest,
    averageDistance: games.length ? total / games.length : 0,
    personalBest: Math.max(0, ...games.map((g) => g.distance)),
    totalDistance: total,
    tiers: tierCounts,
    history: games.toSorted((a, b) => b.date.localeCompare(a.date)),
  };
}
