import { describe, expect, it } from "vitest";
import type { EngineScore, MoveCondition } from "@/types/content";
import { satisfies } from "@/lib/chess/conditions";
import { describePlacement } from "@/lib/chess/placement";
import { legalMoves, looksLikeMove, readMoves, toUci } from "@/lib/chess/moves";
import { bestScore, isQualityMove } from "@/lib/chess/quality";
import { evaluateAnswer } from "@/lib/questions/evaluate";
import { localContent } from "@/lib/questions/schedule";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const CASTLE = "r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 4 9";
const EN_PASSANT = "rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3";
const PROMOTE = "r1b3k1/1P3ppp/8/8/8/8/5PPP/6K1 w - - 0 1";
const uci = (fen: string, notation: string) => {
  const moves = readMoves(fen, notation).map(toUci);
  return moves.length > 1 ? moves : (moves[0] ?? null);
};
const qualifying = (fen: string, condition: MoveCondition) =>
  legalMoves(fen)
    .filter((m) => satisfies(m, condition))
    .map((m) => m.san)
    .sort();

describe("resolving moves", () => {
  it("accepts SAN and UCI", () => {
    expect(uci(START, "Nf3")).toBe("g1f3");
    expect(uci(START, "e2e4")).toBe("e2e4");
  });
  it.each(["e5", "Ke2", "e2e5", "e7e5", "nonsense", "", "a9b9"])("rejects %s from the start", (m) =>
    expect(uci(START, m)).toBeNull(),
  );
  it("handles castling in every common spelling", () => {
    for (const m of ["O-O", "0-0", "o-o", "e1g1"]) expect(uci(CASTLE, m)).toBe("e1g1");
    for (const m of ["O-O-O", "0-0-0", "e1c1"]) expect(uci(CASTLE, m)).toBe("e1c1");
  });
  it("handles en passant", () => {
    expect(readMoves(EN_PASSANT, "exf6")[0]?.isEnPassant()).toBe(true);
    expect(uci(EN_PASSANT, "exf6 e.p.")).toBe("e5f6");
    expect(uci(EN_PASSANT, "exd6")).toBeNull();
  });
  it("promotes to a queen unless told otherwise", () => {
    expect(uci(PROMOTE, "b8")).toBe("b7b8q");
    expect(uci(PROMOTE, "b7b8n")).toBe("b7b8n");
    expect(uci(PROMOTE, "bxa8=R")).toBe("b7a8r");
    expect(uci(PROMOTE, "b8 knight")).toBe("b7b8n");
  });
  it.each([
    ["nf3", "g1f3"],
    ["Knight to f3", "g1f3"],
    ["horse f3", "g1f3"],
    ["1. e4", "e2e4"],
    ["pawn to e4", "e2e4"],
    ["E4", "e2e4"],
    ["b2b4", "b2b4"],
  ])("understands %s", (raw, expected) => expect(uci(START, raw)).toBe(expected));
  it("understands castling and captures in words", () => {
    for (const m of ["castle", "castles", "castle kingside", "short castle"])
      expect(uci(CASTLE, m)).toBe("e1g1");
    expect(uci(CASTLE, "castle queenside")).toBe("e1c1");
    expect(uci(PROMOTE, "pawn takes c8")).toBe("b7c8q");
    expect(uci(CASTLE, "bishop takes e6")).toBe("c4e6");
  });
  it("returns every piece that could have been meant", () =>
    expect(uci("4k3/8/8/8/8/8/8/1N2KN2 w - - 0 1", "Nd2")).toEqual(["b1d2", "f1d2"]));
  it("tells a move from other text", () => {
    for (const m of ["e4", "Ke4", "O-O", "queen h5"]) expect(looksLikeMove(m)).toBe(true);
    for (const m of ["sicilian", "", "i9", "take the pawn", "?"])
      expect(looksLikeMove(m)).toBe(false);
  });
});

describe("move conditions", () => {
  it("finds checks and mates", () => {
    expect(qualifying("6k1/5ppp/8/8/8/8/1Q3PPP/R3R1K1 w - - 0 1", { type: "checkmate" })).toEqual([
      "Qb8#",
      "Ra8#",
      "Re8#",
    ]);
    expect(qualifying("4k3/8/8/3N4/8/1B6/8/R2QK2R w KQ - 0 1", { type: "check" })).toHaveLength(7);
  });
  it("counts en passant as a capture", () =>
    expect(qualifying(EN_PASSANT, { type: "capture" })).toEqual(["exf6"]));
  it("only credits an attack made by the piece that moved", () => {
    const afterQueenTakes = "rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3";
    expect(qualifying(afterQueenTakes, { type: "attacks", square: "d5" })).toEqual([
      "Bc4",
      "Nc3",
      "Qf3",
      "Qh5",
      "c4",
    ]);
  });
  it("needs a forking piece that is safe", () => {
    // Qd8+ would hit king and bishop, but the bishop simply takes the queen.
    expect(
      qualifying("6k1/r4ppp/8/8/7b/8/5PPP/3Q2K1 w - - 0 1", { type: "fork", minTargets: 2 }),
    ).not.toContain("Qd8+");
  });
});

describe("pictured positions", () => {
  it("puts every piece on its square and says so in words", () => {
    expect(describePlacement("1k6/8/5B2/2N5/8/8/4R3/6K1")).toBe(
      "White has a king on g1, a rook on e2, a bishop on f6 and a knight on c5. Black has a king on b8.",
    );
    expect(describePlacement("8/8/8/8/8/6N1/8/3Q4")).toBe(
      "White has a queen on d1 and a knight on g3.",
    );
  });
});

describe("move quality", () => {
  const cp = (n: number): EngineScore => ({ cp: n, mate: null });
  const mate = (n: number): EngineScore => ({ cp: null, mate: n });
  it.each([
    ["the exact limit", cp(50), cp(-50), true],
    ["one centipawn too many", cp(50), cp(-51), false],
    ["a slower mate", mate(2), mate(6), true],
    ["a crushing edge instead of mate", mate(2), cp(900), true],
    ["throwing away a mate", mate(2), cp(100), false],
    ["walking into mate", cp(0), mate(-3), false],
    ["the longest defence", mate(-6), mate(-6), true],
    ["a quicker loss", mate(-6), mate(-2), false],
    ["winning less in a won position", cp(1500), cp(700), true],
    ["letting a won position slip", cp(1500), cp(200), false],
    ["the same rule when worse", cp(-300), cp(-390), true],
    ["a collapse when worse", cp(-300), cp(-450), false],
  ] as const)("%s", (_, best, played, ok) => expect(isQualityMove(best, played, 100)).toBe(ok));

  it("ranks mates above centipawns and picks the best", () => {
    expect(bestScore([cp(300), mate(5), mate(2), mate(-1)])).toEqual(mate(2));
    expect(bestScore([mate(-1), mate(-7)])).toEqual(mate(-7));
  });
});

describe("move questions from the bank", () => {
  const judge = (id: string, move: string) =>
    evaluateAnswer(localContent().questions.get(id)!, move);
  it("rewards rarity among strong moves and rejects weak ones", () => {
    expect(judge("good-sicilian", "Nf3")).toMatchObject({
      outcome: "correct",
      answer: { tier: "pawn" },
    });
    expect(judge("good-sicilian", "b2b3")).toMatchObject({
      outcome: "correct",
      answer: { tier: "queen" },
    });
    expect(judge("good-sicilian", "g4")).toMatchObject({ outcome: "incorrect" });
  });
  it("accepts every legal move when the question says so", () => {
    for (const m of legalMoves(START)) expect(judge("first-move", m.san).outcome).toBe("correct");
  });
  it("counts an impossible move as wrong, but not text that is no move at all", () => {
    expect(judge("first-move", "Ke2").outcome).toBe("incorrect");
    expect(judge("first-move", "the sicilian").outcome).toBe("unreadable");
  });
  it("scores a legal move that misses the condition as incorrect", () =>
    expect(judge("defend-e5", "a6")).toMatchObject({ outcome: "incorrect" }));
  it("takes the reading that counts when two knights fit", () =>
    // After 3. Bb5, only the g8 knight belongs on e7.
    expect(judge("good-ruy-lopez", "Ne7")).toMatchObject({
      outcome: "correct",
      answer: { canonical: "Nge7" },
    }));
});
