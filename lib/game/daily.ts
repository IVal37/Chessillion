import { PLAYED_ONCE } from "@/lib/scoring/config";

/** The date of challenge #1. Changing it renumbers every challenge, so treat it as permanent. */
export const FIRST_CHALLENGE_DATE = "2026-12-27";
const DAY_MS = 86_400_000;

/** The time zone whose day begins first. No player anywhere is on a later date. */
const EARLIEST_ZONE = "Pacific/Kiritimati";

/** The calendar date where the player is. Without a zone, the zone of the device it runs on. */
export function localDate(now: Date, timeZone?: string): string {
  // Swedish dates are written year-month-day.
  return now.toLocaleDateString("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

/** The latest date that has begun anywhere in the world. */
export const latestDate = (now: Date) => localDate(now, EARLIEST_ZONE);

/**
 * A zone name a browser sent, or UTC if it is not a real one. Only named zones count: a raw offset
 * such as +23:59 would let someone reach a day that has not begun anywhere.
 */
export function safeTimeZone(name: string | null): string {
  if (!name || !/^[A-Za-z]/.test(name)) return "UTC";
  try {
    return new Intl.DateTimeFormat("en", { timeZone: name }).resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** 1 on the first day; zero or negative before launch. */
export function challengeNumber(date: string): number {
  return daysBetween(FIRST_CHALLENGE_DATE, date) + 1;
}

/** The next midnight on the player's own device, also when the clocks change that day. */
export function nextChallengeAt(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
}

/**
 * Zero-based rotation slot for a date. Stable for every player and every server. The first
 * `PLAYED_ONCE` slots are used once; the others repeat.
 */
export function rotationIndex(date: string, slots: number): number {
  const repeating = slots - PLAYED_ONCE;
  if (repeating < 1) throw new Error("The rotation is empty");
  const day = challengeNumber(date) - 1;
  if (day < PLAYED_ONCE) return Math.max(0, day);
  return PLAYED_ONCE + ((day - PLAYED_ONCE) % repeating);
}

export function formatChallengeNumber(n: number): string {
  return `#${String(n).padStart(3, "0")}`;
}
