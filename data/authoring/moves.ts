import type { AuthoredMove } from "./types";

type Draft = Omit<AuthoredMove, "kind" | "category">;
const move = (d: Draft): AuthoredMove => ({ kind: "move", category: "move", ...d });
type Difficulty = AuthoredMove["difficulty"];

/** Any legal move counts; rarity comes from real games. */
const any = (id: string, line: string, difficulty: Difficulty, prompt: string) =>
  move({ id, family: "any-move", prompt, difficulty, position: { line }, rule: { type: "any" } });

/** The move must hold up against an engine; rarity comes from real games. */
const good = (id: string, line: string, difficulty: Difficulty, setup: string) => {
  const white = line.split(/\s+/).filter((t) => !/^\d+\.$/.test(t)).length % 2 === 0;
  return move({
    id,
    family: "good-move",
    prompt: `${setup} Name a good move for ${white ? "White" : "Black"}.`,
    difficulty,
    position: { line },
    rule: { type: "quality" },
  });
};

const firstMoves = [
  any("first-move", "", 1, "Name a first move for White."),
  move({
    id: "first-move-pawn",
    family: "any-move",
    prompt: "Name a first move for White that uses a pawn.",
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
  any("reply-to-e4", "1. e4", 1, "White opens 1. e4. Name a reply for Black."),
  any("reply-to-d4", "1. d4", 1, "White opens 1. d4. Name a reply for Black."),
  any("reply-to-c4", "1. c4", 1, "White opens 1. c4. Name a reply for Black."),
  any("reply-to-nf3", "1. Nf3", 1, "White opens 1. Nf3. Name a reply for Black."),
  any("reply-to-f4", "1. f4", 2, "White opens 1. f4. Name a reply for Black."),
  move({
    id: "pawn-reply-to-e4",
    family: "any-move",
    prompt: "White opens 1. e4. Name a pawn move Black can reply with.",
    difficulty: 1,
    position: { line: "1. e4" },
    rule: { type: "condition", condition: { type: "movesPiece", pieces: ["p"] } },
  }),
];

const goodMoves = [
  good("good-open-game", "1. e4 e5", 1, "The game starts 1. e4 e5."),
  good("good-sicilian", "1. e4 c5", 1, "Black plays the Sicilian: 1. e4 c5."),
  good("good-french", "1. e4 e6", 2, "Black plays the French: 1. e4 e6."),
  good("good-caro", "1. e4 c6", 2, "Black plays the Caro-Kann: 1. e4 c6."),
  good("good-scandinavian", "1. e4 d5", 1, "Black plays the Scandinavian: 1. e4 d5."),
  good("good-queens-pawn", "1. d4 d5", 1, "The game starts 1. d4 d5."),
  good("good-indian", "1. d4 Nf6", 1, "The game starts 1. d4 Nf6."),
  good("good-pirc", "1. e4 d6", 2, "Black plays the Pirc: 1. e4 d6."),
  good("good-english", "1. c4 e5", 2, "White plays the English: 1. c4 e5."),
  good(
    "good-queens-gambit",
    "1. d4 d5 2. c4",
    2,
    "White plays the Queen’s Gambit: 1. d4 d5 2. c4.",
  ),
  good("good-kings-gambit", "1. e4 e5 2. f4", 2, "White plays the King’s Gambit: 1. e4 e5 2. f4."),
  good(
    "good-bishops-opening",
    "1. e4 e5 2. Bc4",
    2,
    "White plays the Bishop’s Opening: 1. e4 e5 2. Bc4.",
  ),
  good("good-vienna", "1. e4 e5 2. Nc3", 2, "White plays the Vienna: 1. e4 e5 2. Nc3."),
  good("good-open-sicilian", "1. e4 c5 2. Nf3", 2, "In the Sicilian, White plays 1. e4 c5 2. Nf3."),
  good("good-indian-c4", "1. d4 Nf6 2. c4", 2, "The game starts 1. d4 Nf6 2. c4."),
  good("good-french-d4", "1. e4 e6 2. d4 d5", 3, "In the French, Black plays 1. e4 e6 2. d4 d5."),
  good("good-kings-knight", "1. e4 e5 2. Nf3", 1, "The game starts 1. e4 e5 2. Nf3."),
  good("good-three-knights", "1. e4 e5 2. Nf3 Nc6", 1, "The game starts 1. e4 e5 2. Nf3 Nc6."),
  good(
    "good-italian",
    "1. e4 e5 2. Nf3 Nc6 3. Bc4",
    2,
    "White plays the Italian: 1. e4 e5 2. Nf3 Nc6 3. Bc4.",
  ),
  good(
    "good-ruy-lopez",
    "1. e4 e5 2. Nf3 Nc6 3. Bb5",
    2,
    "White plays the Ruy Lopez: 1. e4 e5 2. Nf3 Nc6 3. Bb5.",
  ),
  good(
    "good-scotch",
    "1. e4 e5 2. Nf3 Nc6 3. d4",
    3,
    "White plays the Scotch: 1. e4 e5 2. Nf3 Nc6 3. d4.",
  ),
  good("good-petrov", "1. e4 e5 2. Nf3 Nf6", 3, "Black plays the Petrov: 1. e4 e5 2. Nf3 Nf6."),
  good("good-qgd", "1. d4 d5 2. c4 e6", 3, "Black declines the Queen’s Gambit: 1. d4 d5 2. c4 e6."),
  good("good-slav", "1. d4 d5 2. c4 c6", 3, "Black plays the Slav: 1. d4 d5 2. c4 c6."),
];

type Goal = Omit<Draft, "family" | "rule"> & {
  condition: Extract<Draft["rule"], { type: "condition" }>["condition"];
};
const goal = ({ condition, ...rest }: Goal) =>
  move({ family: "goal", ...rest, rule: { type: "condition", condition } });

const goals = [
  goal({
    id: "defend-e5",
    prompt: "After 1. e4 e5 2. Nf3, name a move that defends Black’s pawn on e5.",
    difficulty: 1,
    position: { line: "1. e4 e5 2. Nf3" },
    condition: { type: "defends", square: "e5" },
  }),
  goal({
    id: "defend-e4",
    prompt: "After 1. e4 e5 2. Nf3 Nf6, name a move that defends White’s pawn on e4.",
    difficulty: 2,
    position: { line: "1. e4 e5 2. Nf3 Nf6" },
    condition: { type: "defends", square: "e4" },
    ranked: ["Nc3", "d3", "Qe2", "Bd3", "Ng5"],
  }),
  goal({
    id: "defend-e5-from-queen",
    prompt: "After 1. e4 e5 2. Qh5, name a move that defends Black’s pawn on e5.",
    difficulty: 1,
    position: { line: "1. e4 e5 2. Qh5" },
    condition: { type: "defends", square: "e5" },
  }),
  goal({
    id: "attack-queen",
    prompt: "After 1. e4 d5 2. exd5 Qxd5, name a move that attacks Black’s queen.",
    difficulty: 1,
    position: { line: "1. e4 d5 2. exd5 Qxd5" },
    condition: { type: "attacks", square: "d5" },
  }),
  goal({
    id: "aim-at-f7",
    prompt: "After 1. e4 e5, name a White move that aims a piece at f7.",
    difficulty: 2,
    position: { line: "1. e4 e5" },
    condition: { type: "attacks", square: "f7" },
  }),
  goal({
    id: "move-a-knight",
    prompt: "After 1. e4 e5 2. Nf3 Nc6, name a knight move for White.",
    difficulty: 1,
    position: { line: "1. e4 e5 2. Nf3 Nc6" },
    condition: { type: "movesPiece", pieces: ["n"] },
  }),
  goal({
    id: "move-a-bishop",
    prompt: "After 1. e4 e5 2. Nf3 Nc6, name a bishop move for White.",
    difficulty: 1,
    position: { line: "1. e4 e5 2. Nf3 Nc6" },
    condition: { type: "movesPiece", pieces: ["b"] },
  }),
  goal({
    id: "move-the-queen",
    prompt: "After 1. e4 e5, name a queen move for White.",
    difficulty: 1,
    position: { line: "1. e4 e5" },
    condition: { type: "movesPiece", pieces: ["q"] },
  }),
  goal({
    id: "move-a-pawn",
    prompt: "After 1. e4 c5, name a pawn move for White.",
    difficulty: 1,
    position: { line: "1. e4 c5" },
    condition: { type: "movesPiece", pieces: ["p"] },
  }),
  goal({
    id: "answer-bishop-check",
    prompt: "After 1. d4 e6 2. c4 Bb4+, name a move that gets White out of check.",
    difficulty: 1,
    position: { line: "1. d4 e6 2. c4 Bb4+" },
    condition: { type: "escapesCheck" },
    ranked: ["Bd2", "Nc3", "Nd2", "Qd2"],
  }),
  goal({
    id: "answer-queen-check",
    prompt: "After 1. e4 d5 2. exd5 Qxd5 3. Nc3 Qe5+, name a move that gets White out of check.",
    difficulty: 2,
    position: { line: "1. e4 d5 2. exd5 Qxd5 3. Nc3 Qe5+" },
    condition: { type: "escapesCheck" },
    ranked: ["Be2", "Qe2", "Nge2", "Nce2", "Ne4"],
  }),
  goal({
    id: "stop-scholars-mate",
    prompt: "After 1. e4 e5 2. Bc4 Nc6 3. Qh5, name a Black move that stops checkmate.",
    difficulty: 1,
    position: { line: "1. e4 e5 2. Bc4 Nc6 3. Qh5" },
    condition: { type: "stopsMate" },
    ranked: ["g6", "Qe7", "Qf6", "Nh6", "d5", "Ke7", "Qg5", "Qh4"],
  }),
];

/** Small positions, shown in a still picture: keeping track of the pieces is not the question. */
type Small = Omit<Goal, "prompt" | "position"> & { fen: string; ask: string };
const small = ({ fen, ask, ...rest }: Small) =>
  goal({
    ...rest,
    family: "small-position",
    position: { fen },
    board: fen.split(" ")[0],
    prompt: `Name a White move that ${ask}.`,
  } as Goal);

const smallPositions = [
  small({
    id: "check-queen",
    fen: "4k3/8/8/8/8/8/8/3QK3 w - - 0 1",
    ask: "gives check",
    difficulty: 1,
    condition: { type: "check" },
    ranked: ["Qh5+", "Qa4+", "Qe2+", "Qd8+", "Qd7+"],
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
    id: "mate-queen-rook",
    fen: "6k1/1R1Q4/8/8/8/8/8/7K w - - 0 1",
    ask: "is checkmate",
    difficulty: 1,
    condition: { type: "checkmate" },
    ranked: ["Qg7#", "Rb8#", "Qe8#", "Qd8#", "Qc8#"],
  }),
  small({
    id: "mate-many-ways",
    fen: "7k/5Q2/8/8/8/8/6R1/4B2K w - - 0 1",
    ask: "is checkmate",
    difficulty: 2,
    condition: { type: "checkmate" },
    ranked: ["Qg7#", "Qg8#", "Rg8#", "Qh5#", "Rh2#", "Bc3#"],
  }),
  small({
    id: "mate-close-queen",
    fen: "7k/5R2/6Q1/8/8/8/8/4K3 w - - 0 1",
    ask: "is checkmate",
    difficulty: 1,
    condition: { type: "checkmate" },
    ranked: ["Qg7#", "Rf8#", "Qh7#", "Rh7#"],
  }),
  small({
    id: "fork-the-rooks",
    fen: "4k3/8/r7/3N4/6Q1/8/4r3/2K5 w - - 0 1",
    ask: "attacks two black pieces at once and is safe",
    difficulty: 3,
    condition: { type: "fork", minTargets: 2 },
    ranked: ["Nc7+", "Qxe2+", "Qc8+", "Qc4", "Qh5+"],
  }),
  small({
    id: "pin-the-rook",
    fen: "6k1/8/4r3/8/4B3/8/2Q5/7K w - - 0 1",
    ask: "pins the black rook to its king",
    difficulty: 3,
    condition: { type: "pinOrSkewer" },
    ranked: ["Bd5", "Qb3", "Qc4", "Qa2"],
  }),
  small({
    id: "skewer-the-rook",
    fen: "4k2r/1Q6/8/8/R7/8/8/6K1 w - - 0 1",
    ask: "checks the king with the black rook lined up behind it",
    difficulty: 2,
    condition: { type: "pinOrSkewer" },
    ranked: ["Ra8#", "Qb8+", "Qc8+", "Qa8+"],
  }),
  small({
    id: "capture-anything",
    fen: "6k1/3Q1p2/8/3r1p2/8/6N1/4b3/4K3 w - - 0 1",
    ask: "captures something",
    difficulty: 1,
    condition: { type: "capture" },
    ranked: ["Qxd5", "Kxe2", "Nxe2", "Nxf5", "Qxf7+", "Qxf5"],
  }),
  small({
    id: "threaten-mate",
    fen: "6k1/2Q5/8/6p1/8/8/2R5/6K1 w - - 0 1",
    ask: "threatens checkmate next move",
    difficulty: 2,
    condition: { type: "threatensMate" },
    ranked: ["Re2", "Rd2", "Rb2", "Ra2", "Qe7", "Qd7", "Qb7", "Qa7"],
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

export const moves: AuthoredMove[] = [...firstMoves, ...goodMoves, ...goals, ...smallPositions];

/** "1. e4 e5 2. Nf3" → ["e4", "e5", "Nf3"] */
export const sansOf = (line: string) => line.split(/\s+/).filter((t) => t && !/^\d+\.+$/.test(t));

const lineOf = (q: AuthoredMove) => ("line" in q.position ? q.position.line : null);
/** Move orders whose replies are counted in the reference games. */
export const REFERENCE_LINES = [
  ...new Set(moves.filter((q) => !q.ranked).flatMap((q) => lineOf(q) ?? [])),
];
/** Move orders whose replies are evaluated with an engine. */
export const QUALITY_LINES = [
  ...new Set(moves.filter((q) => q.rule.type === "quality").map((q) => lineOf(q)!)),
];
