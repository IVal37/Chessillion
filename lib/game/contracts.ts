/** Request schemas and response shapes shared by the API routes and the browser. */
import { z } from "zod";
import { QUESTIONS_PER_CHALLENGE } from "@/lib/scoring/config";
import type { Tier } from "@/types/content";
import type { AttemptStatus, DailyRow, OverallRow } from "@/lib/repositories/types";
import type { Distribution } from "./distribution";
import type { PlayerStats } from "./stats";

const sessionId = z.uuid();
const index = z
  .number()
  .int()
  .min(0)
  .max(QUESTIONS_PER_CHALLENGE - 1);
const idempotencyKey = z.uuid();

export const openQuestionRequest = z.object({ sessionId, index });
export const answerRequest = z.object({
  sessionId,
  index,
  idempotencyKey,
  answer: z.string().trim().min(1).max(120),
});
export const timeoutRequest = z.object({
  sessionId,
  index,
  idempotencyKey,
  /** Whatever was in the answer box when time ran out. */
  answer: z.string().trim().max(120).optional(),
});
export const reportRequest = z.object({
  attemptId: z.uuid(),
  text: z.string().trim().min(3).max(500),
});
export const pageRequest = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export const resultsRequest = z.object({ date: z.iso.date().optional() });

/** What a player may know about an open question. Never includes answers. */
export type PublicQuestion = {
  prompt: string;
  kind: "text" | "move";
  /** Pieces to show in a still picture, as in the first field of a FEN. */
  board: string | null;
};

export type ActiveQuestion = { index: number; deadlineAt: string; question: PublicQuestion };

export type RevealedAttempt = {
  attemptId: string;
  index: number;
  prompt: string;
  status: Exclude<AttemptStatus, "open">;
  submitted: string | null;
  canonical: string | null;
  correct: boolean;
  tier: Tier | null;
  distance: number;
};

export type ChallengeInfo = { number: number; date: string };

export type SessionView = {
  id: string;
  challenge: ChallengeInfo;
  status: "in_progress" | "completed";
  currentIndex: number;
  totalDistance: number;
  attempts: RevealedAttempt[];
  active: ActiveQuestion | null;
  serverNow: string;
};

export type OpenQuestionResponse =
  | { state: "active"; active: ActiveQuestion; serverNow: string }
  /** The deadline had already passed, or another tab answered. */
  | { state: "settled"; attempt: RevealedAttempt; session: SessionView; serverNow: string };

export type SettleResponse = {
  state: "settled";
  attempt: RevealedAttempt;
  session: SessionView;
  duplicate: boolean;
};
/** Neither of the last two decides anything: the player can go on until time runs out. */
export type AnswerResponse =
  | SettleResponse
  | { state: "wrong"; submitted: string }
  /** Only the spelling was off. The player sends the corrected answer again to confirm it. */
  | { state: "respelled"; meant: string };

export type ResultsView = {
  session: SessionView;
  distribution: Distribution;
};

export type LeaderboardView<Row extends DailyRow | OverallRow> = {
  rows: Row[];
  page: number;
  pages: number;
  total: number;
  /** False in local demo mode, where nothing is a real ranking. */
  ranked: boolean;
  challenge?: ChallengeInfo;
};

export type StatsView = PlayerStats & { displayName: string; ranked: boolean };

export type MeView = {
  mode: "demo" | "supabase";
  player: { displayName: string; isGuest: boolean; email: string | null } | null;
};

export type ApiError = { error: { code: string; message: string } };
