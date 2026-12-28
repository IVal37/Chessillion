import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { generatedName } from "@/lib/auth/names";
import { challengeNumber } from "@/lib/game/daily";
import { GameError, type ErrorCode } from "@/lib/game/errors";
import { scheduledQuestions } from "@/lib/questions/schedule";
import { CURRENT_SCORING_VERSION } from "@/lib/scoring/config";
import { questionSchema, tierSchema } from "@/types/content";
import type {
  Attempt,
  Challenge,
  FinalizeInput,
  GameRepository,
  PageRequest,
  Session,
} from "./types";

/** The two PostgREST calls this adapter needs, so tests can run it against a plain Postgres. */
export type Database = Pick<SupabaseClient, "rpc" | "from">;

const timestamp = z.string().transform((s) => new Date(s).toISOString());

const challengeRow = z.object({
  id: z.string(),
  date: z.string(),
  number: z.number(),
  scoringVersion: z.string(),
  questions: z.array(z.object({ id: z.string(), question: questionSchema })),
});

const sessionRow = z
  .object({
    id: z.string(),
    player_id: z.string(),
    challenge_id: z.string(),
    status: z.enum(["in_progress", "completed"]),
    current_question_index: z.number(),
    total_distance: z.number(),
    started_at: timestamp,
    completed_at: timestamp.nullable(),
  })
  .transform((r): Session => ({
    id: r.id,
    playerId: r.player_id,
    challengeId: r.challenge_id,
    status: r.status,
    currentIndex: r.current_question_index,
    totalDistance: r.total_distance,
    startedAt: r.started_at,
    completedAt: r.completed_at,
  }));

const attemptRow = z.object({
  id: z.string(),
  session_id: z.string(),
  opened_at: timestamp,
  deadline_at: timestamp,
  submitted_at: timestamp.nullable(),
  submitted_answer: z.string().nullable(),
  canonical_answer: z.string().nullable(),
  is_correct: z.boolean(),
  rarity_tier: tierSchema.nullable(),
  distance_awarded: z.number(),
  response_status: z.enum(["open", "answered", "timeout"]),
});

const toAttempt = (raw: unknown, index: number): Attempt => {
  const r = attemptRow.parse(raw);
  return {
    id: r.id,
    sessionId: r.session_id,
    index,
    openedAt: r.opened_at,
    deadlineAt: r.deadline_at,
    submittedAt: r.submitted_at,
    submittedAnswer: r.submitted_answer,
    canonicalAnswer: r.canonical_answer,
    isCorrect: r.is_correct,
    tier: r.rarity_tier,
    distance: r.distance_awarded,
    status: r.response_status,
  };
};

const RAISED: Partial<Record<string, [ErrorCode, string]>> = {
  NOT_FOUND: ["NOT_FOUND", "That could not be found."],
  WRONG_QUESTION: ["WRONG_QUESTION", "That question is not up yet."],
  QUESTION_NOT_OPEN: ["QUESTION_NOT_OPEN", "Open the question before answering it."],
};

function fail(error: { message: string }): never {
  const known = RAISED[error.message];
  if (known) throw new GameError(...known);
  throw new Error(`Database request failed: ${error.message}`);
}

/** Published challenges never change, so each server instance may keep the ones it has seen. */
const challengeCache = new Map<string, Challenge>();
const CACHED_CHALLENGES = 8;

/** Production adapter. Uses the service role, so it must only ever run on the server. */
export class SupabaseRepository implements GameRepository {
  constructor(
    private readonly db: Database,
    private readonly cache: Map<string, Challenge> = challengeCache,
  ) {}

  private async rpc(name: string, args: Record<string, unknown>): Promise<unknown> {
    const { data, error } = await this.db.rpc(name, args);
    if (error) fail(error);
    return data;
  }

  private remember(raw: unknown): Challenge | null {
    if (!raw) return null;
    const challenge = challengeRow.parse(raw);
    if (this.cache.size >= CACHED_CHALLENGES) this.cache.delete(this.cache.keys().next().value!);
    this.cache.set(challenge.id, challenge);
    return challenge;
  }

  async challengeForDate(date: string): Promise<Challenge | null> {
    const cached = [...this.cache.values()].find((c) => c.date === date);
    if (cached) return cached;
    const existing = this.remember(await this.rpc("get_challenge", { p_date: date }));
    if (existing) return existing;
    // Nothing was prepared for this date: publish the deterministic local schedule. The database
    // ignores the call if another server got there first.
    const questions = scheduledQuestions(date);
    if (!questions) return null;
    await this.publish(date, questions);
    return this.remember(await this.rpc("get_challenge", { p_date: date }));
  }

  async publish(
    date: string,
    questions: Challenge["questions"][number]["question"][],
  ): Promise<void> {
    await this.rpc("publish_challenge", {
      p_date: date,
      p_number: challengeNumber(date),
      p_scoring_version: CURRENT_SCORING_VERSION,
      p_questions: questions,
    });
  }

  async challengeById(id: string) {
    return this.cache.get(id) ?? this.remember(await this.rpc("get_challenge", { p_id: id }));
  }

  async ensurePlayer(id: string) {
    const { error } = await this.db
      .from("profiles")
      .upsert(
        { id, display_name: generatedName(id) },
        { onConflict: "id", ignoreDuplicates: true },
      );
    if (error) fail(error);
    const { data, error: readError } = await this.db
      .from("profiles")
      .select("display_name")
      .eq("id", id)
      .single();
    if (readError) fail(readError);
    return { id, displayName: z.object({ display_name: z.string() }).parse(data).display_name };
  }

  async renamePlayer(id: string, displayName: string) {
    const { error } = await this.db
      .from("profiles")
      .upsert(
        { id, display_name: displayName, updated_at: new Date().toISOString() },
        { onConflict: "id" },
      );
    if (error) fail(error);
    return { id, displayName };
  }

  async startSession(playerId: string, challengeId: string, now: Date) {
    return sessionRow.parse(
      await this.rpc("start_session", {
        p_player: playerId,
        p_challenge: challengeId,
        p_now: now.toISOString(),
      }),
    );
  }

  private async oneSession(filters: Record<string, string>): Promise<Session | null> {
    let query = this.db.from("game_sessions").select("*");
    for (const [column, value] of Object.entries(filters)) query = query.eq(column, value);
    const { data, error } = await query.order("started_at", { ascending: false }).limit(1);
    if (error) fail(error);
    return data?.[0] ? sessionRow.parse(data[0]) : null;
  }

  findSession(playerId: string, challengeId: string) {
    return this.oneSession({ player_id: playerId, challenge_id: challengeId });
  }

  sessionById(id: string) {
    return this.oneSession({ id });
  }

  latestSession(playerId: string) {
    return this.oneSession({ player_id: playerId });
  }

  async attempts(sessionId: string) {
    // Questions are opened strictly in order, so opening time is question order.
    const { data, error } = await this.db
      .from("question_attempts")
      .select("*")
      .eq("session_id", sessionId)
      .order("opened_at", { ascending: true });
    if (error) fail(error);
    return (data ?? []).map((row, index) => toAttempt(row, index));
  }

  async openAttempt({
    sessionId,
    index,
    now,
    deadline,
  }: {
    sessionId: string;
    index: number;
    now: Date;
    deadline: Date;
  }) {
    const row = await this.rpc("open_attempt", {
      p_session: sessionId,
      p_index: index,
      p_now: now.toISOString(),
      p_deadline: deadline.toISOString(),
    });
    return toAttempt(row, index);
  }

  async recordMiss({
    sessionId,
    index,
    submitted,
  }: {
    sessionId: string;
    index: number;
    submitted: string;
  }) {
    await this.rpc("record_miss", {
      p_session: sessionId,
      p_index: index,
      p_submitted: submitted,
    });
  }

  async finalizeAttempt(input: FinalizeInput) {
    const raw = await this.rpc("finalize_attempt", {
      p_session: input.sessionId,
      p_index: input.index,
      p_status: input.status,
      p_submitted: input.submittedAnswer,
      p_canonical: input.canonicalAnswer,
      p_correct: input.isCorrect,
      p_tier: input.tier,
      p_distance: input.distance,
      p_key: input.idempotencyKey,
      p_now: input.now.toISOString(),
    });
    const result = z
      .object({ attempt: z.unknown(), session: sessionRow, duplicate: z.boolean() })
      .parse(raw);
    return {
      attempt: toAttempt(result.attempt, input.index),
      session: result.session,
      duplicate: result.duplicate,
    };
  }

  async history(playerId: string) {
    return z
      .object({
        games: z.array(z.object({ date: z.string(), number: z.number(), distance: z.number() })),
        tiers: z.array(tierSchema.nullable()),
      })
      .parse(await this.rpc("player_history", { p_player: playerId }));
  }

  async dailyLeaderboard(challengeId: string, { limit, offset, viewerId }: PageRequest) {
    const rows = z
      .array(
        z.object({
          rank: z.number(),
          display_name: z.string(),
          distance: z.number(),
          is_you: z.boolean(),
          total: z.number(),
        }),
      )
      .parse(
        await this.rpc("daily_leaderboard", {
          p_challenge: challengeId,
          p_limit: limit,
          p_offset: offset,
          p_viewer: viewerId,
        }),
      );
    return {
      total: rows[0]?.total ?? 0,
      rows: rows.map((r) => ({
        rank: r.rank,
        displayName: r.display_name,
        distance: r.distance,
        isYou: r.is_you,
      })),
    };
  }

  async scoreCounts(challengeId: string) {
    return z
      .array(z.object({ score: z.number(), players: z.number() }))
      .parse(await this.rpc("score_counts", { p_challenge: challengeId }));
  }

  async overallLeaderboard({ limit, offset, viewerId }: PageRequest) {
    const rows = z
      .array(
        z.object({
          rank: z.number(),
          display_name: z.string(),
          total_distance: z.number(),
          games: z.number(),
          average: z.number(),
          best: z.number(),
          is_you: z.boolean(),
          total: z.number(),
        }),
      )
      .parse(
        await this.rpc("overall_leaderboard", {
          p_limit: limit,
          p_offset: offset,
          p_viewer: viewerId,
        }),
      );
    return {
      total: rows[0]?.total ?? 0,
      rows: rows.map((r) => ({
        rank: r.rank,
        displayName: r.display_name,
        totalDistance: r.total_distance,
        games: r.games,
        average: r.average,
        best: r.best,
        isYou: r.is_you,
      })),
    };
  }

  async reportAnswer({
    playerId,
    attemptId,
    text,
  }: {
    playerId: string;
    attemptId: string;
    text: string;
    now: Date;
  }) {
    await this.rpc("report_answer", { p_player: playerId, p_attempt: attemptId, p_text: text });
  }
}
