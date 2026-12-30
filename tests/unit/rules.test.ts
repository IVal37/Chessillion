import { describe, expect, it } from "vitest";
import {
  addDays,
  challengeNumber,
  FIRST_CHALLENGE_DATE,
  latestDate,
  localDate,
  nextChallengeAt,
  rotationIndex,
  safeTimeZone,
} from "@/lib/game/daily";
import { canTransition, transition, type GameEvent, type GameState } from "@/lib/game/machine";
import { rankByScore } from "@/lib/game/ranking";
import { shareText } from "@/lib/game/share";
import { computeStats, computeStreaks } from "@/lib/game/stats";
import { displayNameSchema, generatedName } from "@/lib/auth/names";
import { MemoryRateLimiter } from "@/lib/server/rate-limit";
import { localContent, scheduledQuestions } from "@/lib/questions/schedule";
import { questionProblems } from "@/lib/questions/validate";
import { serverConfig } from "@/lib/server/config";
import { PLAYED_ONCE } from "@/lib/scoring/config";

describe("daily schedule", () => {
  it("switches at midnight where the player is", () => {
    const la = "America/Los_Angeles";
    expect(localDate(new Date("2027-01-02T07:59:59.999Z"), la)).toBe("2027-01-01");
    expect(localDate(new Date("2027-01-02T08:00:00Z"), la)).toBe("2027-01-02");
    expect(localDate(new Date("2027-01-01T14:59:59Z"), "Asia/Tokyo")).toBe("2027-01-01");
    expect(localDate(new Date("2027-01-01T15:00:00Z"), "Asia/Tokyo")).toBe("2027-01-02");
    expect(latestDate(new Date("2027-01-01T10:00:00Z"))).toBe("2027-01-02");
  });
  it("counts down to the device's own midnight, also when the clocks change", () => {
    const next = nextChallengeAt(new Date(2027, 1, 28, 12));
    expect([next.getFullYear(), next.getMonth(), next.getDate()]).toEqual([2027, 2, 1]);
    expect([next.getHours(), next.getMinutes(), next.getSeconds()]).toEqual([0, 0, 0]);
    const zone = process.env.TZ;
    try {
      process.env.TZ = "America/Los_Angeles";
      const hours = (iso: string) =>
        (nextChallengeAt(new Date(iso)).getTime() - Date.parse(iso)) / 3_600_000;
      expect(hours("2027-01-01T20:12:00Z")).toBeCloseTo(11.8);
      expect(hours("2027-03-14T08:00:00Z")).toBe(23);
      expect(hours("2027-11-07T07:00:00Z")).toBe(25);
    } finally {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
  });
  it("accepts only real, named time zones", () => {
    expect(safeTimeZone("America/Los_Angeles")).toBe("America/Los_Angeles");
    for (const bad of [null, "", "undefined", "Mars/Olympus", "+23:59", "-23:00"])
      expect(safeTimeZone(bad)).toBe("UTC");
  });
  it("numbers challenges from launch", () => {
    expect(challengeNumber(FIRST_CHALLENGE_DATE)).toBe(1);
    expect(challengeNumber(addDays(FIRST_CHALLENGE_DATE, 23))).toBe(24);
    expect(scheduledQuestions(addDays(FIRST_CHALLENGE_DATE, -1))).toBeNull();
  });
  it("is deterministic and only repeats after the full rotation", () => {
    const { rotation } = localContent();
    const days = Array.from({ length: rotation.length }, (_, i) =>
      addDays(FIRST_CHALLENGE_DATE, i),
    );
    const sets = days.map((d) =>
      scheduledQuestions(d)!
        .map((q) => q.id)
        .join(),
    );
    expect(new Set(sets).size).toBe(rotation.length);
    // The days from before the ten-answer rule do not come round again.
    expect(rotationIndex(addDays(FIRST_CHALLENGE_DATE, rotation.length), rotation.length)).toBe(
      PLAYED_ONCE,
    );
    for (const day of days) {
      const categories: string[] = scheduledQuestions(day)!.map((q) => q.category);
      expect(categories.filter((c) => c === "trivia").length).toBeGreaterThanOrEqual(2);
      expect(categories.at(-1)).toBe("move");
      expect(new Set(categories).size).toBeGreaterThanOrEqual(4);
    }
  });
  it("always leaves a beginner something to say", () => {
    for (const q of localContent().questions.values())
      expect(
        q.answers.filter((a) => a.tier === "pawn" || a.tier === "knight").length,
        q.id,
      ).toBeGreaterThan(0);
  });
  it("asks nothing with fewer than ten answers after the first days", () => {
    const { questions, rotation } = localContent();
    for (const id of rotation.slice(PLAYED_ONCE).flatMap((day) => day.questionIds))
      expect(questions.get(id)!.answers.length, id).toBeGreaterThanOrEqual(10);
  });
  it("ships at least 240 questions and 30 complete days", () => {
    expect(localContent().questions.size).toBeGreaterThanOrEqual(240);
    expect(localContent().rotation.length).toBeGreaterThanOrEqual(30);
  });
});

describe("content validation", () => {
  const question = localContent().questions.get("first-move")!;
  it("rejects invented percentages, truncated data and mismatched tiers", () => {
    const curated = {
      ...question,
      answers: question.answers.map((a) => ({ ...a, source: "curated" as const })),
    };
    expect(questionProblems(curated).join()).toContain("must not carry a percentage");
    expect(
      questionProblems({ ...question, dataset: { ...question.dataset!, complete: false } }).join(),
    ).toContain("truncated");
    expect(
      questionProblems({
        ...question,
        answers: question.answers.map((a) => ({ ...a, tier: "queen" as const })),
      }).join(),
    ).toContain("tier does not match");
  });
  it("rejects a move set that disagrees with the rules of chess", () => {
    expect(questionProblems({ ...question, answers: question.answers.slice(1) }).join()).toContain(
      "qualifies but has no rarity",
    );
  });
});

describe("streaks", () => {
  const today = "2027-01-10";
  it.each([
    [[], 0, 0],
    [["2027-01-10"], 1, 1],
    [["2027-01-09", "2027-01-08"], 2, 2],
    [["2027-01-08"], 0, 1],
    [["2027-01-10", "2027-01-09", "2027-01-05", "2027-01-04", "2027-01-03"], 2, 3],
    [["2027-01-10", "2027-01-10"], 1, 1],
  ] as [string[], number, number][])("%j → current %i, longest %i", (dates, current, longest) => {
    expect(computeStreaks(dates, today)).toEqual({ current, longest });
  });
  it("continues across a month boundary", () =>
    expect(computeStreaks(["2027-02-28", "2027-03-01"], "2027-03-01").current).toBe(2));
});

describe("statistics", () => {
  it("summarises completed games", () => {
    const stats = computeStats(
      [
        { date: "2027-01-01", number: 6, distance: 8 },
        { date: "2027-01-02", number: 7, distance: 21 },
      ],
      ["pawn", null, "queen"],
      "2027-01-02",
    );
    expect(stats).toMatchObject({
      gamesPlayed: 2,
      averageDistance: 14.5,
      personalBest: 21,
      totalDistance: 29,
      currentStreak: 2,
    });
    expect(stats.tiers).toMatchObject({ pawn: 1, queen: 1, miss: 1, bishop: 0 });
  });
  it("copes with no games", () =>
    expect(computeStats([], [], "2027-01-02")).toMatchObject({
      averageDistance: 0,
      personalBest: 0,
    }));
});

describe("ranking", () => {
  it("shares ranks on ties and skips the next", () => {
    const rows = [
      { n: "d", s: 5 },
      { n: "b", s: 20 },
      { n: "a", s: 20 },
      { n: "c", s: 12 },
    ];
    expect(
      rankByScore(
        rows,
        (r) => r.s,
        (r) => r.n,
      ).map((r) => `${r.rank}${r.n}`),
    ).toEqual(["1a", "1b", "3c", "4d"]);
  });
});

describe("share text", () => {
  it("matches the agreed format without spoilers", () => {
    expect(
      shareText({ number: 24, score: 255, tiers: ["pawn", "rook", null, "queen", "king"] }),
    ).toBe("Chessillion #024\n255/700\n\u265F\uFE0E ♜ · ♛ ♚");
  });
});

describe("game state machine", () => {
  const play = (events: GameEvent[], from: GameState = "LOADING") =>
    events.reduce<GameState>(transition, from);
  it("walks through a question", () => {
    expect(
      play([
        "NO_SESSION",
        "SESSION_READY",
        "OPEN_QUESTION",
        "QUESTION_SHOWN",
        "SUBMIT",
        "REVEAL",
        "MOVE",
        "SETTLED",
      ]),
    ).toBe("NEXT_QUESTION");
    expect(play(["OPEN_QUESTION"], "NEXT_QUESTION")).toBe("QUESTION_LOADING");
    expect(play(["FINISH"], "NEXT_QUESTION")).toBe("RESULTS");
  });
  it("skips movement after a miss", () =>
    expect(play(["SETTLED"], "ANSWER_REVEAL")).toBe("NEXT_QUESTION"));
  it("restores an active question after a refresh", () =>
    expect(play(["SESSION_ACTIVE"])).toBe("QUESTION_ACTIVE"));
  it.each([
    ["SUBMITTING", "SUBMIT"],
    ["ANSWER_REVEAL", "SUBMIT"],
    ["ANSWER_REVEAL", "REVEAL"],
    ["PIECE_MOVING", "OPEN_QUESTION"],
    ["RESULTS", "OPEN_QUESTION"],
    ["READY", "SUBMIT"],
    ["QUESTION_ACTIVE", "OPEN_QUESTION"],
  ] as [GameState, GameEvent][])("ignores %s + %s", (state, event) => {
    expect(canTransition(state, event)).toBe(false);
    expect(transition(state, event)).toBe(state);
  });
  it("recovers from errors by reloading", () =>
    expect(play(["FAIL", "RETRY"], "SUBMITTING")).toBe("LOADING"));
});

describe("names, limits and configuration", () => {
  it("generates stable valid names", () => {
    const id = "6f1c2a34-0000-4000-8000-000000000001";
    expect(generatedName(id)).toBe(generatedName(id));
    expect(displayNameSchema.safeParse(generatedName(id)).success).toBe(true);
  });
  it.each(["ab", "me@example.com", "<b>x</b>", "Admin", " ", "x".repeat(25)])(
    "rejects the display name %j",
    (n) => expect(displayNameSchema.safeParse(n).success).toBe(false),
  );
  it("limits bursts and then recovers", async () => {
    let now = 0;
    const limiter = new MemoryRateLimiter(() => now);
    const rule = { name: "t", limit: 2, windowSeconds: 10 };
    expect([
      await limiter.allow(rule, "a"),
      await limiter.allow(rule, "a"),
      await limiter.allow(rule, "a"),
      await limiter.allow(rule, "b"),
    ]).toEqual([true, true, false, true]);
    now = 10_000;
    expect(await limiter.allow(rule, "a")).toBe(true);
  });
  it("is a demo without credentials but refuses a partial setup", () => {
    expect(serverConfig({ NODE_ENV: "test" }).mode).toBe("demo");
    expect(() =>
      serverConfig({ NODE_ENV: "test", NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co" }),
    ).toThrow("not fully configured");
  });
});
