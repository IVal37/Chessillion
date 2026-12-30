import type { PGlite } from "@electric-sql/pglite";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GameService } from "@/lib/game/service";
import { addDays, FIRST_CHALLENGE_DATE } from "@/lib/game/daily";
import { scheduledQuestions } from "@/lib/questions/schedule";
import { fileRepository } from "@/lib/repositories/local-file";
import { SupabaseRepository } from "@/lib/repositories/supabase";
import { createAuthUser, createDatabase, postgrest } from "../helpers/pglite";

describe("database security and integrity", () => {
  let pg: PGlite;
  let repo: SupabaseRepository;
  let service: GameService;
  const [alice, bob] = [crypto.randomUUID(), crypto.randomUUID()];

  const as = (role: "anon" | "authenticated", sub: string | null, sql: string) =>
    pg.transaction(async (tx) => {
      await tx.exec(`set local role ${role}`);
      await tx.query("select set_config('request.jwt.sub', $1, true)", [sub ?? ""]);
      return (await tx.query<Record<string, unknown>>(sql)).rows;
    });

  beforeAll(async () => {
    pg = await createDatabase();
    for (const id of [alice, bob]) await createAuthUser(pg, id);
    repo = new SupabaseRepository(postgrest(pg), new Map());
    service = new GameService(repo, () => new Date("2027-01-03T12:00:00Z"));
    for (const id of [alice, bob]) {
      const { id: session } = await service.start(id);
      await service.openQuestion(id, session, 0);
      await service.answer(id, {
        sessionId: session,
        index: 0,
        idempotencyKey: crypto.randomUUID(),
        answer: scheduledQuestions("2027-01-03")![0]!.answers[0]!.key,
      });
    }
  });
  afterAll(() => pg.close());

  it.each([
    "questions",
    "question_versions",
    "accepted_answers",
    "daily_challenge_questions",
    "aggregate_answer_statistics",
    "rate_limits",
  ])("hides %s from browsers", async (table) => {
    await expect(as("anon", null, `select * from public.${table}`)).rejects.toThrow(
      /permission denied/,
    );
    await expect(as("authenticated", alice, `select * from public.${table}`)).rejects.toThrow(
      /permission denied/,
    );
  });

  it("shows players only their own rows", async () => {
    for (const table of ["profiles", "game_sessions", "question_attempts"]) {
      expect(await as("authenticated", alice, `select * from public.${table}`), table).toHaveLength(
        1,
      );
      await expect(as("anon", null, `select * from public.${table}`)).rejects.toThrow(
        /permission denied/,
      );
    }
    expect(await as("authenticated", alice, "select player_id from public.game_sessions")).toEqual([
      { player_id: alice },
    ]);
  });

  it.each([
    "update public.game_sessions set total_distance = 25",
    "update public.question_attempts set deadline_at = now() + interval '1 day'",
    "update public.question_attempts set is_correct = true",
    "delete from public.game_sessions",
    "update public.profiles set display_name = 'Hacked'",
  ])("blocks a player from running: %s", async (sql) => {
    await expect(as("authenticated", alice, sql)).rejects.toThrow(/permission denied/);
  });

  it.each([
    "get_challenge('2027-01-03')",
    "overall_leaderboard(1, 0)",
    "consume_rate_limit('x', 1, 1)",
    `player_history('${bob}')`,
  ])("blocks browsers from calling %s", async (call) => {
    await expect(as("authenticated", alice, `select * from public.${call}`)).rejects.toThrow(
      /permission denied/,
    );
  });

  it("does not reveal future challenges", async () => {
    await repo.publish("2099-01-01", scheduledQuestions("2099-01-01")!);
    expect(
      await as(
        "anon",
        null,
        "select * from public.daily_challenges where challenge_date = '2099-01-01'",
      ),
    ).toEqual([]);
  });

  it("never replaces or edits a published challenge", async () => {
    const before = await repo.challengeForDate("2027-01-03");
    await repo.publish("2027-01-03", scheduledQuestions("2027-01-04")!);
    const fresh = await new SupabaseRepository(postgrest(pg), new Map()).challengeForDate(
      "2027-01-03",
    );
    expect(fresh).toEqual(before);
    await expect(
      pg.query("update public.accepted_answers set rarity_tier = 'queen'"),
    ).rejects.toThrow(/immutable/);
    await expect(pg.query("delete from public.question_versions")).rejects.toThrow(/immutable/);
  });

  it("round-trips a question exactly and versions changed content", async () => {
    const source = scheduledQuestions("2027-01-03")!;
    expect((await repo.challengeForDate("2027-01-03"))!.questions.map((q) => q.question)).toEqual(
      source,
    );
    const edited = source.map((q, i) => (i === 0 ? { ...q, prompt: `${q.prompt} (edited)` } : q));
    await repo.publish("2027-03-01", edited);
    const versions = (await new SupabaseRepository(postgrest(pg), new Map()).challengeForDate(
      "2027-03-01",
    ))!.questions.map((q) => q.question.version);
    expect(versions).toEqual([2, 1, 1, 1, 1, 1, 1]);
  });

  it("enforces one session per player and day, and one attempt per question", async () => {
    await expect(
      pg.query(
        "insert into public.game_sessions (player_id, challenge_id) select player_id, challenge_id from public.game_sessions limit 1",
      ),
    ).rejects.toThrow(/unique/);
    await expect(
      pg.query(
        "insert into public.question_attempts (session_id, challenge_question_id, opened_at, deadline_at) select session_id, challenge_question_id, opened_at, deadline_at from public.question_attempts limit 1",
      ),
    ).rejects.toThrow(/unique/);
  });

  it("keeps the session when a guest becomes a permanent account", async () => {
    // Supabase converts an anonymous user in place, so the player id, and with it every row, is unchanged.
    const before = await service.current(alice);
    await repo.renamePlayer(alice, "Alice");
    const after = await service.start(alice);
    expect(after.id).toBe(before!.id);
    expect(
      (await pg.query("select 1 from public.game_sessions where player_id = $1", [alice])).rows,
    ).toHaveLength(1);
  });

  it("counts answers anonymously", async () => {
    const { rows } = await pg.query<{ response_count: number }>(
      "select response_count from public.aggregate_answer_statistics",
    );
    expect(rows).toEqual([{ response_count: 2 }]);
  });

  it("shares rate limits through the database", async () => {
    const hit = async () =>
      (
        await postgrest(pg).rpc("consume_rate_limit", {
          p_key: "k",
          p_limit: 2,
          p_window_seconds: 60,
        })
      ).data;
    expect([await hit(), await hit(), await hit()]).toEqual([true, true, false]);
  });
});

describe("seed data", () => {
  it("loads on a fresh database, twice, and matches the local schedule", async () => {
    const pg = await createDatabase();
    const seed = readFileSync(path.resolve(import.meta.dirname, "../../supabase/seed.sql"), "utf8");
    await pg.exec(seed);
    await pg.exec(seed);
    const days = 14;
    expect((await pg.query("select 1 from public.daily_challenges")).rows).toHaveLength(days);
    const repo = new SupabaseRepository(postgrest(pg), new Map());
    for (const i of [0, days - 1]) {
      const date = addDays(FIRST_CHALLENGE_DATE, i);
      const stored = await repo.challengeForDate(date);
      expect(stored?.questions.map((q) => q.question)).toEqual(scheduledQuestions(date));
    }
    await pg.close();
  });
});

describe("local persistence", () => {
  const file = () => path.join(mkdtempSync(path.join(tmpdir(), "chessillion-")), "demo.json");

  it("survives a restart", async () => {
    const at = file();
    const player = crypto.randomUUID();
    const clock = () => new Date("2027-01-03T12:00:00Z");
    const before = new GameService(fileRepository(at), clock);
    const { id } = await before.start(player);
    await before.openQuestion(player, id, 0);
    expect(await new GameService(fileRepository(at), clock).current(player)).toMatchObject({
      id,
      active: { deadlineAt: "2027-01-03T12:00:40.000Z" },
    });
  });

  it("lets a player start afresh on a day whose questions were replaced", async () => {
    const at = file();
    const player = crypto.randomUUID();
    const clock = () => new Date("2026-12-29T12:00:00Z");
    const { id } = await new GameService(fileRepository(at), clock).start(player);
    // As it was saved before the questions changed.
    writeFileSync(at, readFileSync(at, "utf8").replaceAll("2026-12-29-r2", "2026-12-29-r1"));
    const after = new GameService(fileRepository(at), clock);
    expect(await after.current(player)).toBeNull();
    const again = await after.start(player);
    expect(again.id).not.toBe(id);
    expect(again.challenge).toEqual({ date: "2026-12-29", number: 3 });
    // The earlier game is kept, not deleted.
    expect(Object.keys(JSON.parse(readFileSync(at, "utf8")).sessions)).toEqual([id, again.id]);
  });

  it("sets an unreadable file aside rather than overwriting it", async () => {
    const at = file();
    writeFileSync(at, "{broken");
    await fileRepository(at).ensurePlayer(crypto.randomUUID());
    expect(JSON.parse(readFileSync(at, "utf8")).players).toBeTruthy();
  });
});
