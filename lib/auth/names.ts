import { z } from "zod";

const ADJECTIVES = [
  "Quiet",
  "Bold",
  "Patient",
  "Clever",
  "Steady",
  "Curious",
  "Swift",
  "Careful",
  "Calm",
  "Daring",
  "Subtle",
  "Wry",
];
const NOUNS = [
  "Pawn",
  "Knight",
  "Bishop",
  "Rook",
  "Queen",
  "Gambit",
  "Fianchetto",
  "Tempo",
  "Castle",
  "Endgame",
];

/** A stable, friendly name derived from the player id, so no lookup or randomness is needed. */
export function generatedName(playerId: string): string {
  let hash = 2166136261;
  for (const c of playerId) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619) >>> 0;
  const adjective = ADJECTIVES[hash % ADJECTIVES.length]!;
  const noun = NOUNS[Math.floor(hash / 97) % NOUNS.length]!;
  return `${adjective} ${noun} ${1000 + (Math.floor(hash / 7919) % 9000)}`;
}

export const displayNameSchema = z
  .string()
  .trim()
  .min(3, "Use at least 3 characters.")
  .max(24, "Use at most 24 characters.")
  .regex(
    /^[\p{L}\p{N}][\p{L}\p{N} _.-]*$/u,
    "Use letters, numbers, spaces, dots, hyphens or underscores.",
  )
  .refine((name) => !/^(admin|moderator|chessillion)\b/i.test(name), "That name is reserved.");
