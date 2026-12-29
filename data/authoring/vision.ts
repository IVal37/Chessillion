import { piecesOf } from "../../lib/chess/placement";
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

/** Every square the pieces in a picture can move to. Pieces block each other's way. */
function reachedIn(board: string): Set<string> {
  const pieces = piecesOf(board);
  const taken = new Set(pieces.map((p) => p.square));
  const open = (a: string, b: string) => {
    const [p, r] = [at(a), at(b)];
    const length = Math.max(...steps(a, b));
    return Array.from({ length: length - 1 }, (_, i) => {
      const part = (i + 1) / length;
      return SQUARES[(p.rank + (r.rank - p.rank) * part) * 8 + p.file + (r.file - p.file) * part]!;
    }).every((square) => !taken.has(square));
  };
  return new Set(
    pieces.flatMap(({ letter, square }) => {
      const piece = ({ n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" } as const)[
        letter as "n"
      ];
      return SQUARES.filter(
        (s) =>
          !taken.has(s) && reaches[piece](square, s) && (piece === "knight" || open(square, s)),
      );
    }),
  );
}

/** The pieces are in the picture. A square counts if any of them can move there. */
const either = (id: string, board: string, pieces: string, difficulty: 1 | 2 | 3) =>
  vision({
    id,
    prompt: `Name a square ${pieces} can move to.`,
    board,
    difficulty,
    where: (s) => reachedIn(board).has(s),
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
  either("two-knights", "8/8/5N2/8/8/2N5/8/8", "either knight", 1),
  either("two-bishops", "8/8/8/8/8/8/8/2B2B2", "either bishop", 1),
  either("king-or-knight", "8/8/8/2K5/5N2/8/8/8", "the king or the knight", 1),
  either("rook-or-knight", "8/8/8/8/3N4/8/8/R7", "the rook or the knight", 1),
  either("queen-or-bishop", "8/8/8/8/2B5/8/8/3Q4", "the queen or the bishop", 1),
  either("queen-or-knight", "8/8/8/4N3/8/8/8/3Q4", "the queen or the knight", 1),
  either("two-rooks", "8/8/8/3R4/8/8/8/R7", "either rook", 1),
  either("bishop-or-knight", "8/8/8/8/2B5/5N2/8/8", "the bishop or the knight", 1),
  vision({
    id: "out-of-reach",
    prompt: "Name an empty square that neither the rook nor the bishop can move to.",
    board: "8/8/8/8/8/2B5/8/4R3",
    difficulty: 2,
    where: (s) => !["c3", "e1"].includes(s) && !reachedIn("8/8/8/8/8/2B5/8/4R3").has(s),
  }),
  vision({
    id: "rook-to-h7",
    prompt: "Name a square where a rook targets h7 on an empty board.",
    difficulty: 1,
    where: (s) => reaches.rook(s, "h7"),
  }),
  vision({
    id: "queen-to-f7",
    prompt: "Name a square where a queen targets f7 on an empty board.",
    difficulty: 1,
    where: (s) => reaches.queen(s, "f7"),
  }),
  vision({
    id: "king-two-steps",
    prompt: "Name a square a king on e4 can reach in one or two moves on an empty board.",
    difficulty: 1,
    where: (s) => s !== "e4" && Math.max(...steps("e4", s)) <= 2,
  }),
  vision({
    id: "pawn-first-steps",
    prompt: "Name a square a white pawn can advance to on its first move.",
    difficulty: 1,
    where: (s) => /[34]$/.test(s),
  }),
  vision({
    id: "starting-pieces",
    prompt: "In the starting position, name a square occupied by a piece other than a pawn.",
    difficulty: 1,
    where: (s) => /[18]$/.test(s),
  }),
  canReach("bishop", "e4", 2),
  canReach("rook", "a1", 1),
  canReach("rook", "d5", 1),
  canReach("queen", "d1", 1),
  canReach("queen", "h5", 2),
  vision({
    id: "queen-blind-spots",
    prompt: "Name a square a queen on d4 cannot move to on an empty board.",
    difficulty: 2,
    where: (s) => s !== "d4" && !reaches.queen("d4", s),
  }),
  vision({
    id: "knight-full-range",
    prompt: "Name a square where a knight has eight possible moves on an empty board.",
    difficulty: 1,
    where: (s) => mobility("knight", s) === 8,
  }),
  vision({
    id: "knight-short-range",
    prompt: "Name a square where a knight has four or fewer possible moves on an empty board.",
    difficulty: 2,
    where: (s) => mobility("knight", s) <= 4,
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
    prompt: "Name a square a pawn can never occupy.",
    difficulty: 2,
    where: (s) => /[18]$/.test(s),
  }),
  vision({
    id: "long-diagonals",
    prompt: "Name a square on either long diagonal.",
    difficulty: 1,
    where: (s) => at(s).file === at(s).rank || at(s).file + at(s).rank === 7,
  }),
  vision({
    id: "center-squares",
    prompt: "Name one of the 16 middle squares of the board.",
    difficulty: 1,
    where: (s) => /^[c-f][3-6]$/.test(s),
  }),
  vision({
    id: "empty-at-start",
    prompt: "Name an empty square in the starting position.",
    difficulty: 1,
    where: (s) => /[3-6]$/.test(s),
  }),
  vision({
    id: "pawn-starts",
    prompt: "Name a square occupied by a pawn in the starting position.",
    difficulty: 1,
    where: (s) => /[27]$/.test(s),
  }),
  vision({
    id: "knight-two-jumps",
    prompt: "Name a square a knight on g1 can reach in exactly two moves on an empty board.",
    difficulty: 3,
    where: (s) =>
      s !== "g1" && SQUARES.some((via) => reaches.knight("g1", via) && reaches.knight(via, s)),
  }),
];
