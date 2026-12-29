import type { AuthoredMove } from "./types";

type Draft = Omit<AuthoredMove, "kind" | "category">;
const move = (d: Draft): AuthoredMove => ({ kind: "move", category: "move", ...d });
type Difficulty = AuthoredMove["difficulty"];

/** Any legal move counts; rarity comes from real games. */
const any = (id: string, line: string, difficulty: Difficulty, prompt: string) =>
  move({ id, family: "any-move", prompt, difficulty, position: { line }, rule: { type: "any" } });

const firstMoves = [
  any("first-move", "", 1, "Name a first move for White."),
  move({
    id: "first-move-pawn",
    family: "any-move",
    prompt: "Name a first move for White with a pawn.",
    difficulty: 1,
    position: { line: "" },
    rule: { type: "condition", condition: { type: "movesPiece", pieces: ["p"] } },
  }),
  move({
    id: "first-move-unusual",
    family: "any-move",
    prompt: "Name a first move for White other than 1. e4 or 1. d4.",
    difficulty: 1,
    position: { line: "" },
    rule: { type: "listed" },
    ranked: "Nf3 c4 Nc3 f4 g3 b3 e3 b4 d3 g4 h4 a4 c3 f3 a3 h3 Nh3 Na3".split(" "),
  }),
  any("reply-to-e4", "1. e4", 1, "White opens with 1. e4. Name a reply for Black."),
  any("reply-to-d4", "1. d4", 1, "White opens with 1. d4. Name a reply for Black."),
  any("reply-to-c4", "1. c4", 1, "White opens with 1. c4. Name a reply for Black."),
  any("reply-to-nf3", "1. Nf3", 1, "White opens with 1. Nf3. Name a reply for Black."),
  any("reply-to-f4", "1. f4", 2, "White opens with 1. f4. Name a reply for Black."),
  move({
    id: "pawn-reply-to-e4",
    family: "any-move",
    prompt: "White opens with 1. e4. Name a pawn move for Black.",
    difficulty: 1,
    position: { line: "1. e4" },
    rule: { type: "condition", condition: { type: "movesPiece", pieces: ["p"] } },
  }),
];

/** Day #001 asked this, so it stays on record exactly as it was played. "Good" is too vague to ask again. */
const retired = [
  move({
    id: "good-kings-knight",
    family: "good-move",
    prompt: "After 1. e4 e5 2. Nf3, name a good move for Black.",
    difficulty: 1,
    position: { line: "1. e4 e5 2. Nf3" },
    rule: { type: "listed", moves: "Nc6 d6 Nf6 d5 Bd6 Qe7 c6 Bb4 Be7".split(" ") },
  }),
];

type Goal = Omit<Draft, "family" | "rule"> & {
  condition: Extract<Draft["rule"], { type: "condition" }>["condition"];
};
const goal = ({ condition, ...rest }: Goal) =>
  move({ family: "goal", ...rest, rule: { type: "condition", condition } });

const goals = [
  goal({
    id: "knight-or-bishop",
    prompt: "After 1. e4 e5 2. Nf3 Nc6, name a knight or bishop move for White.",
    difficulty: 1,
    position: { line: "1. e4 e5 2. Nf3 Nc6" },
    condition: { type: "movesPiece", pieces: ["n", "b"] },
  }),
  goal({
    id: "knight-or-bishop-italian",
    prompt:
      "In the Italian Game (1. e4 e5 2. Nf3 Nc6 3. Bc4), name a knight or bishop move for Black.",
    difficulty: 2,
    position: { line: "1. e4 e5 2. Nf3 Nc6 3. Bc4" },
    condition: { type: "movesPiece", pieces: ["n", "b"] },
  }),
  goal({
    id: "no-pawn-white",
    prompt: "After 1. e4 e5, name a move for White that is not a pawn move.",
    difficulty: 1,
    position: { line: "1. e4 e5" },
    condition: { type: "movesPiece", pieces: ["n", "b", "r", "q", "k"] },
  }),
  goal({
    id: "no-pawn-black",
    prompt: "After 1. e4 e5 2. Nf3, name a move for Black that is not a pawn move.",
    difficulty: 1,
    position: { line: "1. e4 e5 2. Nf3" },
    condition: { type: "movesPiece", pieces: ["n", "b", "r", "q", "k"] },
  }),
  goal({
    id: "no-pawn-queens-pawn",
    prompt: "After 1. d4 d5, name a move for White that is not a pawn move.",
    difficulty: 1,
    position: { line: "1. d4 d5" },
    condition: { type: "movesPiece", pieces: ["n", "b", "r", "q", "k"] },
  }),
  goal({
    id: "pawn-reply-to-c4",
    prompt: "White opens with 1. c4. Name a pawn move for Black.",
    difficulty: 1,
    position: { line: "1. c4" },
    condition: { type: "movesPiece", pieces: ["p"] },
  }),
  goal({
    id: "pawn-move-french",
    prompt: "In the French Defense (1. e4 e6), name a pawn move for White.",
    difficulty: 1,
    position: { line: "1. e4 e6" },
    condition: { type: "movesPiece", pieces: ["p"] },
  }),
  goal({
    id: "pawn-move-italian",
    prompt: "In the Italian Game (1. e4 e5 2. Nf3 Nc6 3. Bc4), name a pawn move for Black.",
    difficulty: 2,
    position: { line: "1. e4 e5 2. Nf3 Nc6 3. Bc4" },
    condition: { type: "movesPiece", pieces: ["p"] },
  }),
  goal({
    id: "pawn-reply-to-d4",
    prompt: "White opens with 1. d4. Name a pawn move for Black.",
    difficulty: 1,
    position: { line: "1. d4" },
    condition: { type: "movesPiece", pieces: ["p"] },
  }),
  goal({
    id: "pawn-move-queens-pawn",
    prompt: "After 1. d4 d5, name a pawn move for White.",
    difficulty: 1,
    position: { line: "1. d4 d5" },
    condition: { type: "movesPiece", pieces: ["p"] },
  }),
  goal({
    id: "pawn-move-sicilian",
    prompt: "In the Sicilian Defense (1. e4 c5 2. Nf3), name a pawn move for Black.",
    difficulty: 1,
    position: { line: "1. e4 c5 2. Nf3" },
    condition: { type: "movesPiece", pieces: ["p"] },
  }),
  goal({
    id: "move-a-pawn",
    prompt: "After 1. e4 c5, name a pawn move for White.",
    difficulty: 1,
    position: { line: "1. e4 c5" },
    condition: { type: "movesPiece", pieces: ["p"] },
  }),
];

/** Small positions, shown in a still picture: keeping track of the pieces is not the question. */
type Small = Omit<Goal, "prompt" | "position"> & { fen: string; ask: string };
const small = ({ fen, ask, ...rest }: Small) =>
  goal({
    ...rest,
    family: `board-${rest.condition.type}`,
    position: { fen },
    board: fen.split(" ")[0],
    prompt: `Name a move for White that ${ask}.`,
  } as Goal);

const smallPositions = [
  small({
    id: "check-from-everywhere",
    fen: "2R5/8/8/3N3Q/K3k3/8/8/8 w - - 0 1",
    ask: "gives check",
    difficulty: 1,
    condition: { type: "check" },
    ranked: "Re8+ Qe5+ Qe2+ Qe8+ Nf6+ Nc3+ Qh4+ Qg4+ Rc4+ Qf3+ Qh7+ Qf5+ Qh1+ Qg6+".split(" "),
  }),
  small({
    id: "check-queen-rook-knight",
    fen: "1R3N2/1K6/8/4k3/7Q/8/8/8 w - - 0 1",
    ask: "gives check",
    difficulty: 1,
    condition: { type: "check" },
    ranked: "Re8+ Qe7+ Qe1+ Qg5+ Qh5+ Qg3+ Nd7+ Ng6+ Qe4+ Qf4+ Qd4+ Qh2+ Qf6+ Qh8+".split(" "),
  }),
  small({
    id: "check-without-queen",
    fen: "3k4/5RB1/8/3N4/8/8/2K5/3R4 w - - 0 1",
    ask: "gives check",
    difficulty: 2,
    condition: { type: "check" },
    ranked: "Rf8+ Bf6+ Nf6+ Rd7+ Nb6+ Nc7+ Ne7+ Nc3+ Nf4+ Ne3+ Nb4+".split(" "),
  }),
  small({
    id: "check-queen-bishop-knight",
    fen: "8/5p2/p3k3/2Q4N/8/4KB2/8/8 w - - 0 1",
    ask: "gives check",
    difficulty: 1,
    condition: { type: "check" },
    ranked: "Qe5+ Qe7+ Qd5+ Qc6+ Qd6+ Bd5+ Bg4+ Nf4+ Ng7+ Qf5+ Qc8+ Qc4+ Qb6+".split(" "),
  }),
  small({
    id: "check-in-the-open",
    fen: "8/8/p3p2N/8/6Q1/4k3/K7/4B3 w - - 0 1",
    ask: "gives check",
    difficulty: 1,
    condition: { type: "check" },
    ranked: "Qe4+ Qg3+ Qf3+ Qg1+ Qxe6+ Qf4+ Qe2+ Nf5+ Bd2+ Bf2+ Qg5+ Qd4+ Qh3+".split(" "),
  }),
  small({
    id: "mate-queen-two-rooks",
    fen: "k7/5R2/1Q2K3/8/8/8/1R6/8 w - - 0 1",
    ask: "delivers checkmate",
    difficulty: 1,
    condition: { type: "checkmate" },
    ranked: "Qb7# Qa7# Rf8# Qb8# Ra7# Ra2# Qd8# Qa5# Qa6# Qc6#".split(" "),
  }),
  small({
    id: "mate-two-queens",
    fen: "1k6/5R2/Q7/8/6K1/2Q5/8/8 w - - 0 1",
    ask: "delivers checkmate",
    difficulty: 1,
    condition: { type: "checkmate" },
    ranked: "Qb7# Qa7# Rf8# Qc7# Rb7# Qb4# Qb3# Qb2# Qh8# Qcc8# Qac8# Qe5# Qg3#".split(" "),
  }),
  small({
    id: "mate-in-the-corner",
    fen: "7k/5Q2/6K1/8/8/1Q6/4R3/8 w - - 0 1",
    ask: "delivers checkmate",
    difficulty: 1,
    condition: { type: "checkmate" },
    ranked: "Qg7# Qh7# Qg8# Qf8# Re8# Rh2# Qe8# Qh3# Qb8# Qf6# Qc3# Qb2#".split(" "),
  }),
  small({
    id: "capture-feast",
    fen: "2r5/8/8/KBp1n2k/pp1Q4/3N4/1r6/8 w - - 0 1",
    ask: "captures a piece or pawn",
    difficulty: 1,
    condition: { type: "capture" },
    ranked: "Qxe5+ Qxb2 Nxe5 Nxb2 Qxc5 Kxa4 Nxc5 Bxa4 Qxb4 Nxb4".split(" "),
  }),
  small({
    id: "capture-crowd",
    fen: "2Q2n2/3p4/1pbRp2k/4N3/4B1r1/7K/8/8 w - - 0 1",
    ask: "captures a piece or pawn",
    difficulty: 1,
    condition: { type: "capture" },
    ranked: "Qxc6 Kxg4 Qxf8+ Nxg4+ Bxc6 Rxc6 Nxc6 Qxd7 Rxd7 Rxe6+ Nxd7".split(" "),
  }),
  small({
    id: "escape-rook-check",
    fen: "7k/1B6/8/r3K3/R7/2NQ4/8/8 w - - 0 1",
    ask: "escapes check",
    difficulty: 1,
    condition: { type: "escapesCheck" },
    ranked: "Rxa5 Kd4 Ke4 Kf4 Kd6 Ke6 Kf6 Bd5 Nd5 Qd5 Nb5 Qb5".split(" "),
  }),
  small({
    id: "escape-second-rank",
    fen: "8/8/8/6k1/8/1QN1R3/r4K2/B7 w - - 0 1",
    ask: "escapes check",
    difficulty: 1,
    condition: { type: "escapesCheck" },
    ranked: "Qxa2 Nxa2 Kf3 Kg3 Kf1 Kg1 Ke1 Re2 Ne2 Qb2 Bb2 Qc2".split(" "),
  }),
  small({
    id: "check-in-the-corner",
    fen: "8/8/6k1/p7/5Q2/K4N2/5R2/8 w - - 0 1",
    ask: "gives check",
    difficulty: 1,
    condition: { type: "check" },
    ranked: "Qg4+ Qg3+ Rg2+ Qf7+ Qg5+ Ne5+ Nh4+ Qf5+ Qf6+ Qd6+ Qe4+ Qh6+".split(" "),
  }),
  small({
    id: "mate-on-the-edge",
    fen: "5k2/1R5K/8/7Q/8/8/8/4R3 w - - 0 1",
    ask: "delivers checkmate",
    difficulty: 1,
    condition: { type: "checkmate" },
    ranked: "Qf7# Re8# Rb8# Qe8# Rf7# Rf1# Qf3# Qh6# Qf5# Qc5#".split(" "),
  }),
  small({
    id: "capture-left-side",
    fen: "7k/8/R1r5/p7/B2p4/2Qb4/1np1N1K1/8 w - - 0 1",
    ask: "captures a piece or pawn",
    difficulty: 1,
    condition: { type: "capture" },
    ranked: "Rxc6 Qxc6 Qxd4+ Nxd4 Qxd3 Rxa5 Qxb2 Bxc6 Qxc2 Qxa5 Bxc2".split(" "),
  }),
  small({
    id: "capture-all-around",
    fen: "8/8/2pb1Nk1/2Q5/6r1/2p2KB1/n2R1p2/8 w - - 0 1",
    ask: "captures a piece or pawn",
    difficulty: 1,
    condition: { type: "capture" },
    ranked: "Nxg4 Bxd6 Qxd6 Kxg4 Rxd6 Rxa2 Qxc6 Kxf2 Qxf2 Rxf2 Bxf2 Qxc3".split(" "),
  }),
  small({
    id: "escape-third-rank",
    fen: "8/2k5/R7/5N2/3Q4/2r2K2/3B4/8 w - - 0 1",
    ask: "escapes check",
    difficulty: 1,
    condition: { type: "escapesCheck" },
    ranked: "Bxc3 Qxc3+ Kf2 Kg2 Be3 Ke2 Kg4 Kf4 Ke4 Ne3 Qe3 Qd3".split(" "),
  }),
  small({
    id: "escape-long-rook",
    fen: "4k3/8/7R/8/N7/6Q1/1K5r/6B1 w - - 0 1",
    ask: "escapes check",
    difficulty: 1,
    condition: { type: "escapesCheck" },
    ranked: "Rxh2 Bxh2 Qxh2 Kc3 Kb3 Ka3 Kc1 Kb1 Ka1 Qf2 Qg2 Bf2".split(" "),
  }),
  small({
    id: "target-f7",
    fen: "7k/5p2/8/1Q6/4R3/7N/8/1BK5 w - - 0 1",
    ask: "targets the f7 square",
    difficulty: 1,
    condition: { type: "attacks", square: "f7" },
    ranked: "Ng5 Re7 Rf4 Qd5 Qe8+ Qh5+ Ba2 Qd7 Qb3 Qc4 Qf5 Qb7 Qf1".split(" "),
  }),
  small({
    id: "target-f7-queen-and-rook",
    fen: "7k/5p2/2N5/8/3R4/2K5/4Q3/3B4 w - - 0 1",
    ask: "targets the f7 square",
    difficulty: 1,
    condition: { type: "attacks", square: "f7" },
    ranked: "Ne5 Rd7 Bb3 Rf4 Qc4 Qh5+ Qf3 Qe7 Qe8+ Nd8 Qe6 Qf2 Qf1 Qa2".split(" "),
  }),
  small({
    id: "defend-knight",
    fen: "8/3k4/2R1p3/B7/3N4/1K6/2P1Q3/8 w - - 0 1",
    ask: "defends the knight",
    difficulty: 1,
    condition: { type: "defends", square: "d4" },
    ranked: "Qe3 c3 Qd2 Kc3 Kc4 Qd3 Rc4 Bc3 Qe4 Bb6 Qd1 Qc4 Qf2 Qe5 Qg4 Rd6+".split(" "),
  }),
  small({
    id: "target-c7",
    fen: "2k5/2p1B3/R6p/8/1Q1N4/8/8/6K1 w - - 0 1",
    ask: "targets the c7 square",
    difficulty: 1,
    condition: { type: "attacks", square: "c7" },
    ranked: "Nb5 Ne6 Ra7 Rc6 Bd6 Qc5 Qb7+ Bd8 Qc4 Qc3 Qd6 Qb8+ Qa5 Qb6".split(" "),
  }),
  small({
    id: "target-b7",
    fen: "2k5/1p6/8/Q7/N1B5/8/8/3R2K1 w - - 0 1",
    ask: "targets the b7 square",
    difficulty: 1,
    condition: { type: "attacks", square: "b7" },
    ranked: "Nc5 Rb1 Rd7 Bd5 Qb5 Qb4 Qb6 Qa6 Ba6 Qa7 Qd5 Qa8+ Qc7+".split(" "),
  }),
  small({
    id: "target-e6",
    fen: "1k6/8/4p1p1/1N5p/8/8/5Q2/1K1B1R2 w - - 0 1",
    ask: "targets the e6 square",
    difficulty: 1,
    condition: { type: "attacks", square: "e6" },
    ranked: "Re1 Nd4 Bb3 Nc7 Bg4 Qe2 Qe3 Qf7 Qf6 Qe1 Qa2 Qf5 Qb6+".split(" "),
  }),
  small({
    id: "check-three-pieces",
    fen: "1k6/8/5B2/2N5/8/8/4R3/6K1 w - - 0 1",
    ask: "gives check",
    difficulty: 2,
    condition: { type: "check" },
    ranked: ["Re8+", "Be5+", "Rb2+", "Nd7+", "Na6+"],
  }),
  small({
    id: "promote",
    fen: "r1b3k1/1P6/8/8/8/8/8/6K1 w - - 0 1",
    ask: "promotes the pawn",
    difficulty: 1,
    condition: { type: "promotion" },
    ranked: "b8=Q bxa8=Q bxc8=Q+ bxa8=R b8=R bxc8=R+ b8=N bxa8=N bxc8=N bxa8=B b8=B bxc8=B".split(
      " ",
    ),
  }),
];

export const moves: AuthoredMove[] = [...firstMoves, ...retired, ...goals, ...smallPositions];

/** "1. e4 e5 2. Nf3" → ["e4", "e5", "Nf3"] */
export const sansOf = (line: string) => line.split(/\s+/).filter((t) => t && !/^\d+\.+$/.test(t));

const lineOf = (q: AuthoredMove) => ("line" in q.position ? q.position.line : null);
/** Move orders whose replies are counted in the reference games. */
export const REFERENCE_LINES = [
  ...new Set(moves.filter((q) => !q.ranked).flatMap((q) => lineOf(q) ?? [])),
];
