import { rank } from "./rank";
import type { AuthoredText } from "./types";

type Point = { file: number; rank: number };
const at = (square: string): Point => ({
  file: square.charCodeAt(0) - 97,
  rank: Number(square[1]) - 1,
});
const SQUARES = Array.from(
  { length: 64 },
  (_, i) => `${"abcdefgh"[i % 8]}${Math.floor(i / 8) + 1}`,
);

const steps = (a: string, b: string) => {
  const [p, r] = [at(a), at(b)];
  return [Math.abs(p.file - r.file), Math.abs(p.rank - r.rank)] as const;
};
const reaches = {
  knight: (a: string, b: string) => {
    const [x, y] = steps(a, b);
    return x * y === 2;
  },
  bishop: (a: string, b: string) => {
    const [x, y] = steps(a, b);
    return x === y && x > 0;
  },
  rook: (a: string, b: string) => {
    const [x, y] = steps(a, b);
    return (x === 0) !== (y === 0);
  },
  queen: (a: string, b: string) => reaches.bishop(a, b) || reaches.rook(a, b),
  king: (a: string, b: string) => Math.max(...steps(a, b)) === 1,
};
type Piece = keyof typeof reaches;
const mobility = (piece: Piece, square: string) =>
  SQUARES.filter((s) => reaches[piece](square, s)).length;
const isLight = (square: string) => (at(square).file + at(square).rank) % 2 === 1;

/**
 * There is no data on which squares people name, so this is a judgement: squares near the center
 * and on White's side come to mind first, corners a little later, and odd edge squares last.
 */
const CORNERS = new Set(["a1", "h1", "a8", "h8"]);
const obscurity = (square: string) => {
  const { file, rank: r } = at(square);
  const edge = Math.max(Math.abs(file - 3.5), Math.abs(r - 3.5));
  const lean = file * 0.03 + r * 0.05;
  return CORNERS.has(square) ? 1.2 + lean : edge + Math.abs(file - 3.5) * 0.2 + lean;
};

type VisionQuestion = {
  id: string;
  prompt: string;
  board?: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  where: (square: string) => boolean;
  /** Letters people put before the square, as in "Nf5". */
  piece?: string;
};
const vision = ({ where, piece, ...rest }: VisionQuestion): AuthoredText => ({
  kind: "text",
  category: "position",
  family: "vision",
  ...rest,
  exact: true,
  tiers: rank(
    SQUARES.filter(where)
      .sort((a, b) => obscurity(a) - obscurity(b))
      .map((s) => (piece ? `${s} | ${piece}${s}` : s)),
  ),
});

const canReach = (piece: Exclude<Piece, "king">, square: string, difficulty: 1 | 2 | 3) =>
  vision({
    id: `${piece}-from-${square}`,
    prompt: `Name a square a ${piece} on ${square} can move to on an empty board.`,
    difficulty,
    where: (s) => reaches[piece](square, s),
    piece: piece === "knight" ? "n" : piece[0],
  });

export const visionQuestions: AuthoredText[] = [
  canReach("knight", "d4", 1),
  canReach("knight", "g1", 1),
  canReach("knight", "e5", 2),
  canReach("knight", "c3", 2),
  canReach("bishop", "c1", 1),
  canReach("bishop", "e4", 2),
  canReach("rook", "a1", 1),
  canReach("rook", "d5", 1),
  canReach("queen", "d1", 1),
  canReach("queen", "h5", 2),
  vision({
    id: "king-from-e4",
    prompt: "Name a square a king on e4 can move to on an empty board.",
    difficulty: 1,
    where: (s) => reaches.king("e4", s),
    piece: "k",
  }),
  vision({
    id: "queen-blind-spots",
    prompt: "Name a square a queen on d4 cannot reach in one move.",
    difficulty: 2,
    where: (s) => s !== "d4" && !reaches.queen("d4", s),
  }),
  vision({
    id: "knight-to-f7",
    prompt: "Name a square from which a knight could jump to f7.",
    difficulty: 3,
    where: (s) => reaches.knight(s, "f7"),
  }),
  vision({
    id: "bishop-to-h7",
    prompt: "Name a square from which a bishop could attack h7 on an empty board.",
    difficulty: 2,
    where: (s) => reaches.bishop(s, "h7"),
  }),
  vision({
    id: "knight-full-range",
    prompt: "Name a square where a knight has all eight moves available on an empty board.",
    difficulty: 1,
    where: (s) => mobility("knight", s) === 8,
  }),
  vision({
    id: "knight-short-range",
    prompt: "Name a square where a knight has four moves or fewer on an empty board.",
    difficulty: 2,
    where: (s) => mobility("knight", s) <= 4,
  }),
  vision({
    id: "queen-and-knight-share",
    prompt: "Name a square the queen and the knight can both move to.",
    board: "8/8/8/8/8/6N1/8/3Q4",
    difficulty: 3,
    where: (s) => reaches.queen("d1", s) && reaches.knight("g3", s) && !["g3", "d1"].includes(s),
  }),
  vision({
    id: "rook-and-bishop-share",
    prompt: "Name a square the rook and the bishop can both move to.",
    board: "8/8/8/8/8/2B5/8/4R3",
    difficulty: 4,
    where: (s) => reaches.rook("e1", s) && reaches.bishop("c3", s),
  }),
  vision({
    id: "light-squares",
    prompt: "Name a light square on the chessboard.",
    difficulty: 1,
    where: isLight,
  }),
  vision({
    id: "dark-squares",
    prompt: "Name a dark square on the chessboard.",
    difficulty: 1,
    where: (s) => !isLight(s),
  }),
  vision({
    id: "pawnless-squares",
    prompt: "Name a square where a pawn can never stand.",
    difficulty: 2,
    where: (s) => /[18]$/.test(s),
  }),
  vision({
    id: "long-diagonals",
    prompt: "Name a square on one of the two long diagonals.",
    difficulty: 1,
    where: (s) => at(s).file === at(s).rank || at(s).file + at(s).rank === 7,
  }),
  vision({
    id: "center-squares",
    prompt: "Name one of the 16 squares in the middle of the board.",
    difficulty: 1,
    where: (s) => /^[c-f][3-6]$/.test(s),
  }),
  vision({
    id: "empty-at-start",
    prompt: "Name a square that is empty when the game starts.",
    difficulty: 1,
    where: (s) => /[3-6]$/.test(s),
  }),
  vision({
    id: "pawn-starts",
    prompt: "Name a square where a pawn starts the game.",
    difficulty: 1,
    where: (s) => /[27]$/.test(s),
  }),
  vision({
    id: "pawn-from-e2",
    prompt: "Name a square a white pawn on e2 could move or capture to.",
    difficulty: 1,
    where: (s) => ["e3", "e4", "d3", "f3"].includes(s),
  }),
  vision({
    id: "knight-two-jumps",
    prompt: "Name a square a knight on g1 could reach in exactly two moves on an empty board.",
    difficulty: 3,
    where: (s) =>
      s !== "g1" && SQUARES.some((via) => reaches.knight("g1", via) && reaches.knight(via, s)),
  }),
  vision({
    id: "queen-and-bishop-share",
    prompt: "Name a square the queen and the bishop can both move to.",
    board: "8/8/8/8/2B5/8/8/3Q4",
    difficulty: 3,
    where: (s) => reaches.queen("d1", s) && reaches.bishop("c4", s),
  }),
  vision({
    id: "starting-minor-pieces",
    prompt: "Name a square where a knight or bishop starts the game.",
    difficulty: 2,
    where: (s) => /^[bcfg][18]$/.test(s),
  }),
];
