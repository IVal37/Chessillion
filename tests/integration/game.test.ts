import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GameService } from "@/lib/game/service";
import { fileRepository } from "@/lib/repositories/local-file";
import { SupabaseRepository } from "@/lib/repositories/supabase";
import type { GameRepository } from "@/lib/repositories/types";
import { scheduledQuestions } from "@/lib/questions/schedule";
import { createAuthUser, createDatabase, postgrest } from "../helpers/pglite";

const DAY = "2027-01-03";
const key = () => crypto.randomUUID();

/** Both adapters must behave identically, so they share one suite. */
describe.each(["local", "supabase"] as const)("a daily game on the %s adapter", (adapter) => {
  let pg: PGlite | null = null;
  let repo: GameRepository;
  let service: GameService;
  let now: Date;
  let player: string;

  const newPlayer = async () => {
    const id = crypto.randomUUID();
    if (pg) await createAuthUser(pg, id);
    return id;
  };
  const wait = (ms: number) => (now = new Date(now.getTime() + ms));
  const at = (iso: string) => (now = new Date(iso));

  /** Picks an answer by its place on the climb, 1 for a pawn to 6 for a king, or a wrong one for 0. */
  const answerWorth = (index: number, squares: number, date = DAY) => {
    const q = scheduledQuestions(date)![index]!;
    const tier = ([null, "pawn", "knight", "bishop", "rook", "queen", "king"] as const)[squares]!;
    if (tier) return q.answers.find((a) => a.tier === tier)!.key;
    return "definitely not an answer";
  };
  /** Answers and expects the question to be over. */
  const settle = async (...args: Parameters<GameService["answer"]>) => {
    const result = await service.answer(...args);
    if (result.state !== "settled") throw new Error("The answer was wrong");
    return result;
  };
  /** Waits until the time is up. */
  const runOut = (who: string, input: Parameters<GameService["timeout"]>[1]) => {
    wait(40_000);
    return service.timeout(who, input);
  };
  const play = async (who: string, worth: number[], date = DAY) => {
    let view = await service.start(who);
    for (const [index, squares] of worth.entries()) {
      await service.openQuestion(who, view.id, index);
      wait(2_000);
      const input = { sessionId: view.id, index, idempotencyKey: key() };
      view = (
        squares === 0
          ? await runOut(who, input)
          : await settle(who, { ...input, answer: answerWorth(index, squares, date) })
      ).session;
    }
    return view;
  };

  beforeAll(async () => {
    if (adapter === "supabase") pg = await createDatabase();
  });
  afterAll(async () => void (await pg?.close()));
  beforeEach(async () => {
    repo = pg ? new SupabaseRepository(postgrest(pg), new Map()) : fileRepository();
    if (pg)
      await pg.exec(
        "truncate public.game_sessions, public.profiles, public.aggregate_answer_statistics cascade",
      );
    service = new GameService(repo, () => now);
    at(`${DAY}T12:00:00Z`);
    player = await newPlayer();
  });

  it("starts at zero, once per day", async () => {
    const first = await service.start(player);
    expect(first).toMatchObject({
      currentIndex: 0,
      totalDistance: 0,
      status: "in_progress",
      active: null,
      attempts: [],
    });
    expect((await service.start(player)).id).toBe(first.id);
    const both = await Promise.all([service.start(player), service.start(player)]);
    expect(new Set(both.map((s) => s.id))).toEqual(new Set([first.id]));
  });

  it("fixes a 40-second deadline that reopening cannot extend", async () => {
    const { id } = await service.start(player);
    const opened = await service.openQuestion(player, id, 0);
    expect(opened).toMatchObject({
      state: "active",
      active: { deadlineAt: `${DAY}T12:00:40.000Z` },
    });
    wait(10_000);
    expect(await service.openQuestion(player, id, 0)).toMatchObject({
      active: { deadlineAt: `${DAY}T12:00:40.000Z` },
    });
    expect((await service.current(player))?.active?.deadlineAt).toBe(`${DAY}T12:00:40.000Z`);
  });

  it("never leaks answers with an open question", async () => {
    const { id } = await service.start(player);
    const opened = await service.openQuestion(player, id, 0);
    const secret = scheduledQuestions(DAY)![0]!;
    const sent = JSON.stringify([opened, await service.current(player)]);
    expect(sent).toContain(secret.prompt);
    for (const word of ["aliases", "rejects", '"answers"', "tier"])
      expect(sent).not.toContain(word);
  });

  it("shows the pieces of a described position, and nothing more", async () => {
    at("2026-12-28T12:00:00Z");
    const { id } = await service.start(player);
    for (const index of [0, 1, 2, 3, 4, 5]) {
      await service.openQuestion(player, id, index);
      await runOut(player, { sessionId: id, index, idempotencyKey: key() });
    }
    expect(await service.openQuestion(player, id, 6)).toMatchObject({
      active: {
        question: {
          prompt: "Name a move for White that gives check.",
          kind: "move",
          board: "1k6/8/5B2/2N5/8/8/4R3/6K1",
        },
      },
    });
  });

  it("perfect play reaches the highest score the database allows", async () => {
    await repo.ensurePlayer(player);
    const challenge = await service.todaysChallenge();
    const session = await repo.startSession(player, challenge.id, now);
    for (const index of [0, 1, 2, 3, 4, 5, 6]) {
      const base = { sessionId: session.id, index, now };
      await repo.openAttempt({ ...base, deadline: new Date(now.getTime() + 40_000) });
      await repo.finalizeAttempt({
        ...base,
        status: "answered",
        submittedAnswer: "x",
        canonicalAnswer: "x",
        isCorrect: true,
        tier: "king",
        distance: 100,
        idempotencyKey: key(),
      });
    }
    expect((await repo.findSession(player, challenge.id))?.totalDistance).toBe(700);
  });

  it("scores a correct answer by rarity and lets a wrong one be retried", async () => {
    const { id } = await service.start(player);
    await service.openQuestion(player, id, 0);
    const right = await service.answer(player, {
      sessionId: id,
      index: 0,
      idempotencyKey: key(),
      answer: answerWorth(0, 3),
    });
    expect(right).toMatchObject({
      attempt: { correct: true, tier: "bishop", distance: 30 },
      session: { totalDistance: 30, currentIndex: 1 },
    });
    await service.openQuestion(player, id, 1);
    const wrong = await service.answer(player, {
      sessionId: id,
      index: 1,
      idempotencyKey: key(),
      answer: "definitely not an answer",
    });
    expect(wrong).toEqual({ state: "wrong", submitted: "definitely not an answer" });
    // The clock keeps its original deadline.
    expect(await service.openQuestion(player, id, 1)).toMatchObject({
      state: "active",
      active: { deadlineAt: `${DAY}T12:00:40.000Z` },
    });
    const retried = await service.answer(player, {
      sessionId: id,
      index: 1,
      idempotencyKey: key(),
      answer: answerWorth(1, 1),
    });
    expect(retried).toMatchObject({
      attempt: { correct: true, tier: "pawn", distance: 10 },
      session: { totalDistance: 40, currentIndex: 2 },
    });
  });

  it("asks before it counts a misspelled answer", async () => {
    const { id } = await service.start(player);
    await service.openQuestion(player, id, 0);
    const answer = scheduledQuestions(DAY)![0]!.answers.find((a) => a.tier === "bishop")!.canonical;
    const input = { sessionId: id, index: 0, idempotencyKey: key() };
    const asked = await service.answer(player, { ...input, answer: `${answer}${answer.at(-1)}` });
    // Nothing is said about what it is worth.
    expect(asked).toEqual({ state: "respelled", meant: answer });
    expect(await service.current(player)).toMatchObject({ totalDistance: 0, currentIndex: 0 });
    expect(await service.answer(player, { ...input, answer })).toMatchObject({
      state: "settled",
      attempt: { correct: true, tier: "bishop", submitted: answer },
    });
  });

  it("scores zero when no guess was right, and keeps the last one for a report", async () => {
    const { id } = await service.start(player);
    await service.openQuestion(player, id, 0);
    for (const answer of ["first guess", "second guess"])
      await service.answer(player, { sessionId: id, index: 0, idempotencyKey: key(), answer });
    wait(60_000);
    expect(await service.current(player)).toMatchObject({
      totalDistance: 0,
      attempts: [{ status: "timeout", correct: false, tier: null, submitted: "second guess" }],
    });
    await service.openQuestion(player, id, 1);
    const input = { sessionId: id, index: 1, idempotencyKey: key() };
    await service.answer(player, { ...input, answer: "third guess" });
    expect(await runOut(player, input)).toMatchObject({
      attempt: { status: "timeout", distance: 0, submitted: "third guess" },
    });
  });

  it("takes what was still in the answer box as a last guess when time runs out", async () => {
    const { id } = await service.start(player);
    const last = async (index: number, answer: string) => {
      await service.openQuestion(player, id, index);
      return runOut(player, { sessionId: id, index, idempotencyKey: key(), answer });
    };
    expect(await last(0, answerWorth(0, 3))).toMatchObject({
      attempt: { status: "answered", correct: true, tier: "bishop", distance: 30 },
      session: { totalDistance: 30, currentIndex: 1 },
    });
    expect(await last(1, "not an answer")).toMatchObject({
      state: "settled",
      attempt: { status: "timeout", correct: false, distance: 0, submitted: "not an answer" },
    });
    expect(await last(2, "")).toMatchObject({ attempt: { status: "timeout", submitted: null } });

    // Not a way to buy more time, nor to end the question early.
    await service.openQuestion(player, id, 3);
    const input = { sessionId: id, index: 3, idempotencyKey: key(), answer: answerWorth(3, 5) };
    await expect(service.timeout(player, input)).rejects.toMatchObject({ code: "TOO_EARLY" });
    wait(42_000);
    expect(await service.timeout(player, input)).toMatchObject({
      attempt: { status: "timeout", distance: 0 },
    });

    // Text that is no move at all is simply a miss, because there is no time left to fix it.
    await last(4, "");
    await last(5, "");
    expect(await last(6, "hello")).toMatchObject({
      attempt: { status: "timeout", distance: 0, submitted: "hello" },
      session: { status: "completed", totalDistance: 30 },
    });
  });

  it("scores a question once, however often it is submitted", async () => {
    const { id } = await service.start(player);
    await service.openQuestion(player, id, 0);
    const input = { sessionId: id, index: 0, idempotencyKey: key(), answer: answerWorth(0, 4) };
    const results = await Promise.all([
      settle(player, input),
      settle(player, input),
      settle(player, { ...input, idempotencyKey: key(), answer: answerWorth(0, 5) }),
    ]);
    expect(results.filter((r) => !r.duplicate)).toHaveLength(1);
    expect(new Set(results.map((r) => r.attempt.canonical)).size).toBe(1);
    const again = await service.timeout(player, { sessionId: id, index: 0, idempotencyKey: key() });
    expect(again).toMatchObject({
      duplicate: true,
      session: { currentIndex: 1, totalDistance: results[0]!.attempt.distance },
    });
  });

  it("enforces question order", async () => {
    const { id } = await service.start(player);
    await expect(service.openQuestion(player, id, 1)).rejects.toMatchObject({
      code: "WRONG_QUESTION",
    });
    await expect(
      service.answer(player, { sessionId: id, index: 0, idempotencyKey: key(), answer: "x" }),
    ).rejects.toMatchObject({ code: "QUESTION_NOT_OPEN" });
    await service.openQuestion(player, id, 0);
    await expect(service.openQuestion(player, id, 1)).rejects.toMatchObject({
      code: "WRONG_QUESTION",
    });
  });

  it("allows for latency, then times out late answers", async () => {
    const { id } = await service.start(player);
    await service.openQuestion(player, id, 0);
    await expect(
      service.timeout(player, { sessionId: id, index: 0, idempotencyKey: key() }),
    ).rejects.toMatchObject({ code: "TOO_EARLY" });
    wait(40_900);
    expect(
      (
        await settle(player, {
          sessionId: id,
          index: 0,
          idempotencyKey: key(),
          answer: answerWorth(0, 1),
        })
      ).attempt.distance,
    ).toBe(10);
    await service.openQuestion(player, id, 1);
    wait(42_000);
    expect(
      await service.answer(player, {
        sessionId: id,
        index: 1,
        idempotencyKey: key(),
        answer: answerWorth(1, 5),
      }),
    ).toMatchObject({ attempt: { status: "timeout", distance: 0, submitted: null } });
  });

  it("records a timeout for a player who comes back after the deadline", async () => {
    const { id } = await service.start(player);
    await service.openQuestion(player, id, 0);
    wait(60_000);
    expect(await service.current(player)).toMatchObject({
      currentIndex: 1,
      active: null,
      attempts: [{ status: "timeout", distance: 0 }],
    });
    expect(await service.openQuestion(player, id, 0)).toMatchObject({
      state: "settled",
      attempt: { status: "timeout" },
    });
  });

  it("keeps the attempt open when the text is not a move", async () => {
    const { id } = await service.start(player);
    for (const index of [0, 1, 2, 3, 4, 5]) {
      await service.openQuestion(player, id, index);
      await runOut(player, { sessionId: id, index, idempotencyKey: key() });
    }
    await service.openQuestion(player, id, 6);
    await expect(
      service.answer(player, { sessionId: id, index: 6, idempotencyKey: key(), answer: "hello" }),
    ).rejects.toMatchObject({ code: "NOT_A_MOVE" });
    expect(
      (
        await settle(player, {
          sessionId: id,
          index: 6,
          idempotencyKey: key(),
          answer: scheduledQuestions(DAY)![6]!.answers[0]!.key,
        })
      ).attempt.correct,
    ).toBe(true);
  });

  it("completes after seven questions and cannot be replayed", async () => {
    const done = await play(player, [6, 4, 0, 1, 4, 0, 0]);
    expect(done).toMatchObject({
      status: "completed",
      currentIndex: 7,
      totalDistance: 230,
    });
    expect(done.attempts.map((a) => a.distance)).toEqual([100, 60, 0, 10, 60, 0, 0]);
    expect(await service.start(player)).toMatchObject({ id: done.id, status: "completed" });
    await expect(service.openQuestion(player, done.id, 7)).rejects.toMatchObject({
      code: "WRONG_QUESTION",
    });
    expect(await service.results(player)).toMatchObject({
      session: { totalDistance: 230 },
      distribution: { estimated: true },
    });
  });

  it("keeps other players out of a session", async () => {
    const { id } = await service.start(player);
    const stranger = await newPlayer();
    await expect(service.openQuestion(stranger, id, 0)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(
      service.answer(stranger, { sessionId: id, index: 0, idempotencyKey: key(), answer: "x" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("lets a game that straddles midnight finish on its own day", async () => {
    at(`${DAY}T23:59:50Z`);
    const { id } = await service.start(player);
    await service.openQuestion(player, id, 0);
    wait(15_000);
    expect(await service.current(player)).toMatchObject({ id, challenge: { date: DAY } });
    expect(
      (
        await settle(player, {
          sessionId: id,
          index: 0,
          idempotencyKey: key(),
          answer: answerWorth(0, 2),
        })
      ).attempt.distance,
    ).toBe(15);
    wait(2 * 60 * 60 * 1000);
    expect(await service.current(player)).toBeNull();
    expect((await service.start(player)).challenge.date).toBe("2027-01-04");
  });

  it("changes the challenge at each player's own midnight", async () => {
    const date = async (timeZone: string) =>
      (await new GameService(repo, () => now, timeZone).todaysChallenge()).date;
    at("2027-01-04T07:59:59Z");
    expect(await date("America/Los_Angeles")).toBe("2027-01-03");
    expect(await date("Asia/Tokyo")).toBe("2027-01-04");
    wait(1_000);
    expect(await date("America/Los_Angeles")).toBe("2027-01-04");
  });

  it("keeps a finished game and its streak when the player travels west", async () => {
    at("2027-01-03T16:00:00Z"); // Already the 4th in Tokyo.
    service = new GameService(repo, () => now, "Asia/Tokyo");
    await play(player, [1, 1, 0, 0, 0, 0, 0], "2027-01-04");
    service = new GameService(repo, () => now, "America/Los_Angeles");
    wait(2 * 60 * 60 * 1000);
    expect((await service.results(player, "2027-01-04")).session.totalDistance).toBe(20);
    expect((await service.stats(player)).currentStreak).toBe(1);
    await expect(service.results(player, "2027-01-05")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("ranks ties equally and ignores unfinished games", async () => {
    const [a, b, c, d] = [player, await newPlayer(), await newPlayer(), await newPlayer()];
    for (const [who, score] of [
      [a, [5, 5, 0, 0, 0, 0, 0]],
      [b, [4, 4, 0, 0, 0, 0, 0]],
      [c, [4, 4, 0, 0, 0, 0, 0]],
      [d, [5, 5]],
    ] as const)
      await play(who, [...score]);
    const challenge = await service.todaysChallenge();
    const board = await repo.dailyLeaderboard(challenge.id, { limit: 25, offset: 0, viewerId: a });
    expect(board.total).toBe(3);
    expect(board.rows.map((r) => [r.rank, r.distance, r.isYou])).toEqual([
      [1, 170, true],
      [2, 120, false],
      [2, 120, false],
    ]);
    expect((await repo.scoreCounts(challenge.id)).toSorted((x, y) => x.score - y.score)).toEqual([
      { score: 120, players: 2 },
      { score: 170, players: 1 },
    ]);
    expect(
      (await repo.dailyLeaderboard(challenge.id, { limit: 1, offset: 1, viewerId: null })).rows,
    ).toHaveLength(1);
  });

  it("adds up lifetime totals, streaks and history across days", async () => {
    await play(player, [1, 1, 1, 0, 0, 0, 0]);
    at("2027-01-04T08:00:00Z");
    await play(player, [5, 5, 0, 0, 0, 0, 0], "2027-01-04");
    const stats = await service.stats(player);
    expect(stats).toMatchObject({
      gamesPlayed: 2,
      totalDistance: 200,
      averageDistance: 100,
      personalBest: 170,
      currentStreak: 2,
    });
    expect(stats.tiers).toMatchObject({ pawn: 3, queen: 2, miss: 9 });
    const { rows } = await repo.overallLeaderboard({ limit: 10, offset: 0, viewerId: player });
    expect(rows).toEqual([
      expect.objectContaining({
        rank: 1,
        totalDistance: 200,
        games: 2,
        average: 100,
        best: 170,
        isYou: true,
      }),
    ]);
  });

  it("keeps names and accepts reports only from the player who answered", async () => {
    const done = await play(player, [1, 0, 0, 0, 0, 0, 0]);
    await repo.renamePlayer(player, "Zugzwang Zoe");
    expect((await repo.ensurePlayer(player)).displayName).toBe("Zugzwang Zoe");
    await service.report(player, done.attempts[1]!.attemptId, "Should have counted");
    await expect(
      service.report(await newPlayer(), done.attempts[1]!.attemptId, "Not mine"),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
