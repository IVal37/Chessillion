import { describe, expect, it } from "vitest";
import type { MoveCondition } from "@/types/content";
import { satisfies } from "@/lib/chess/conditions";
import { describePlacement } from "@/lib/chess/placement";
import { legalMoves, looksLikeMove, readMoves, toUci } from "@/lib/chess/moves";
import { evaluateAnswer } from "@/lib/questions/evaluate";
import { localContent } from "@/lib/questions/schedule";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const CASTLE = "r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 4 9";
const EN_PASSANT = "rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3";
const PROMOTE = "r1b3k1/1P3ppp/8/8/8/8/5PPP/6K1 w - - 0 1";
const uci = (fen: string, notation: string) => {
  const moves = (readMoves(fen, notation)[0] ?? []).map(toUci);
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
    expect(readMoves(EN_PASSANT, "exf6")[0]?.[0]?.isEnPassant()).toBe(true);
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

describe("move questions from the bank", () => {
  const judge = (id: string, move: string) =>
    evaluateAnswer(localContent().questions.get(id)!, move);
  it("rewards the less common of the moves that count", () => {
    expect(judge("first-move", "e4")).toMatchObject({
      outcome: "correct",
      answer: { tier: "pawn" },
    });
    expect(judge("first-move", "b2b3")).toMatchObject({ outcome: "correct" });
  });
  it("counts a square as targeted only by the piece that just moved, and only right now", () => {
    expect(judge("target-f7", "Rf4").outcome).toBe("correct");
    // It could go to f3 and target f7 from there, but that is another move away.
    expect(judge("target-f7", "Re3").outcome).toBe("incorrect");
  });
  it("counts a piece as defended by the piece that just moved", () => {
    for (const move of ["d3", "queen to c3", "Rh4", "Kd3"])
      expect(judge("defend-knight", move).outcome, move).toBe("correct");
    for (const move of ["Qb2", "Rh5", "Ne5"])
      expect(judge("defend-knight", move).outcome, move).toBe("incorrect");
  });
  it("lets a b be a pawn or a bishop, whatever its case", () => {
    const question = localContent().questions.get("defend-knight")!;
    if (question.kind !== "move") throw new Error("not a move question");
    // Both the pawn on b2 and the bishop on d2 can take on c3, and only one of them counts.
    const fen = "4k3/8/8/8/8/2p5/1P1B4/4K3 w - - 0 1";
    const only = (key: string, canonical: string) => ({
      ...question,
      fen,
      validation: { mode: "LISTED_MOVES" as const },
      answers: [{ ...question.answers[0]!, key, canonical }],
    });
    for (const text of ["bxc3", "Bxc3", "BXC3"]) {
      expect(evaluateAnswer(only("b2c3", "bxc3"), text).outcome, text).toBe("correct");
      expect(evaluateAnswer(only("d2c3", "Bxc3"), text).outcome, text).toBe("correct");
    }
  });
  it("accepts every legal move when the question says so", () => {
    for (const m of legalMoves(START)) expect(judge("first-move", m.san).outcome).toBe("correct");
  });
  it("counts an impossible move as wrong, but not text that is no move at all", () => {
    expect(judge("first-move", "Ke2").outcome).toBe("incorrect");
    expect(judge("first-move", "the sicilian").outcome).toBe("unreadable");
  });
  it("scores a legal move that misses the condition as incorrect", () =>
    expect(judge("knight-or-bishop", "a4")).toMatchObject({ outcome: "incorrect" }));
  it.each([
    ["nigth to f3", "Nf3", "knight to f3"],
    ["night f3", "Nf3", "knight f3"],
    ["bishp c4", "Bc4", "bishop c4"],
    ["quen to h5", "Qh5", "queen to h5"],
    ["Knight to f3", "Nf3", null],
    ["Nf3", "Nf3", null],
  ])("forgives a misspelled piece: %s", (text, canonical, meant) =>
    expect(judge("no-pawn-white", text)).toMatchObject({
      outcome: "correct",
      answer: { canonical },
      meant,
    }),
  );
  it("takes the more common reading when two knights fit", () =>
    expect(judge("knight-or-bishop-italian", "Ne7")).toMatchObject({
      outcome: "correct",
      answer: { canonical: "Nge7" },
    }));
});
