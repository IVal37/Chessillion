import type { Question, Tier } from "@/types/content";

export type Player = { id: string; displayName: string };

/** A published, frozen challenge. Contains answer keys: never send this to a client. */
export type Challenge = {
  id: string;
  date: string;
  number: number;
  scoringVersion: string;
  questions: { id: string; question: Question }[];
};

export type AttemptStatus = "open" | "answered" | "timeout";

export type Attempt = {
  id: string;
  sessionId: string;
  index: number;
  openedAt: string;
  deadlineAt: string;
  submittedAt: string | null;
  submittedAnswer: string | null;
  canonicalAnswer: string | null;
  isCorrect: boolean;
  tier: Tier | null;
  distance: number;
  status: AttemptStatus;
};

export type Session = {
  id: string;
  playerId: string;
  challengeId: string;
  status: "in_progress" | "completed";
  /** Index of the first question that has not been finalised; equals 5 when complete. */
  currentIndex: number;
  totalDistance: number;
  startedAt: string;
  completedAt: string | null;
};

export type FinalizeInput = {
  sessionId: string;
  index: number;
  status: Exclude<AttemptStatus, "open">;
  submittedAnswer: string | null;
  canonicalAnswer: string | null;
  isCorrect: boolean;
  tier: Tier | null;
  distance: number;
  idempotencyKey: string;
  now: Date;
};

export type DailyRow = {
  rank: number;
  displayName: string;
  distance: number;
  isYou: boolean;
};
export type OverallRow = {
  rank: number;
  displayName: string;
  totalDistance: number;
  games: number;
  average: number;
  best: number;
  isYou: boolean;
};
export type Page<T> = { rows: T[]; total: number };
export type PageRequest = { limit: number; offset: number; viewerId: string | null };

export type PlayerHistory = {
  games: { date: string; number: number; distance: number }[];
  /** One entry per finalised question in completed games; null is a miss. */
  tiers: (Tier | null)[];
};

/**
 * Persistence for the game. Implementations must make `startSession`, `openAttempt` and
 * `finalizeAttempt` atomic and idempotent; all judging and scoring happens in GameService.
 */
export interface GameRepository {
  /** The published challenge for a date, publishing the scheduled one if none exists yet. */
  challengeForDate(date: string): Promise<Challenge | null>;
  challengeById(id: string): Promise<Challenge | null>;

  ensurePlayer(id: string): Promise<Player>;
  renamePlayer(id: string, displayName: string): Promise<Player>;

  /** Creates the player's only session for this challenge, or returns the existing one. */
  startSession(playerId: string, challengeId: string, now: Date): Promise<Session>;
  findSession(playerId: string, challengeId: string): Promise<Session | null>;
  sessionById(id: string): Promise<Session | null>;
  latestSession(playerId: string): Promise<Session | null>;
  attempts(sessionId: string): Promise<Attempt[]>;

  /** Opens the session's current question, or returns the attempt with its original deadline. */
  openAttempt(input: {
    sessionId: string;
    index: number;
    now: Date;
    deadline: Date;
  }): Promise<Attempt>;
  /** Remembers the latest wrong guess on an open attempt, which stays open. */
  recordMiss(input: { sessionId: string; index: number; submitted: string }): Promise<void>;
  /** Settles the open attempt and updates the session. If already settled, returns it unchanged.
   *  Without a submitted answer, the latest wrong guess is kept. */
  finalizeAttempt(
    input: FinalizeInput,
  ): Promise<{ attempt: Attempt; session: Session; duplicate: boolean }>;

  history(playerId: string): Promise<PlayerHistory>;
  dailyLeaderboard(challengeId: string, page: PageRequest): Promise<Page<DailyRow>>;
  /** How many finished games ended on each score. Scores nobody reached may be left out. */
  scoreCounts(challengeId: string): Promise<{ score: number; players: number }[]>;
  overallLeaderboard(page: PageRequest): Promise<Page<OverallRow>>;

  reportAnswer(input: {
    playerId: string;
    attemptId: string;
    text: string;
    now: Date;
  }): Promise<void>;
}
