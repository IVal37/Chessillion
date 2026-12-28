/**
 * The name, drawn pixel by pixel. Its two i's are the start and the end of every climb: a pawn and
 * a king. Each letter stands on the same line, so taller ones, like the king, rise above the rest.
 */
const C = `
..######..
.########.
####..####
###....###
###.....##
###.......
###.......
###.......
###.....##
###....###
####..####
.########.
..######..`;
const H = `
#####.#####
#####.#####
.###...###.
.###...###.
.###...###.
.#########.
.#########.
.#########.
.###...###.
.###...###.
.###...###.
#####.#####
#####.#####`;
const E = `
#########
#########
.###...##
.###....#
.###..#..
.######..
.######..
.######..
.###..#..
.###....#
.###...##
#########
#########`;
const S = `
.######.#
#########
###...###
###....##
####.....
#######..
.#######.
..#######
.....####
##....###
###...###
#########
#.######.`;
const L = `
#####....
#####....
.###.....
.###.....
.###.....
.###.....
.###.....
.###.....
.###....#
.###...##
.###...##
#########
#########`;
const O = `
..######..
.########.
####..####
###....###
###....###
###....###
###....###
###....###
###....###
###....###
####..####
.########.
..######..`;
const N = `
####...####
#####..####
.####...##.
.#####..##.
.#####..##.
.##.###.##.
.##.###.##.
.##..#####.
.##..#####.
.##...####.
.##...####.
####...###.
####....##.`;
const PAWN = `
..###..
.#####.
.#####.
.#####.
..###..
.#####.
..###..
..###..
..###..
..###..
.#####.
#######
#######`;
const KING = `
....#....
...###...
....#....
.##.#.##.
#########
#########
.#######.
..#####..
.#######.
...###...
...###...
...###...
...###...
...###...
..#####..
.#######.
#########
#########`;

const LETTERS = [C, H, E, S, S, PAWN, L, L, KING, O, N].map((drawing) => ({
  rows: drawing.trim().split("\n"),
  piece: drawing === PAWN || drawing === KING,
}));

const CAP = 13;
const TALLEST = KING.trim().split("\n").length;
/** Room around the letters for the outline, and below them for the depth. */
const MARGIN = 1;
const DEPTH = 2;

type Cell = [x: number, y: number];
const letters: Cell[] = [];
const pieces: Cell[] = [];
let x = MARGIN;
for (const { rows, piece } of LETTERS) {
  rows.forEach((row, i) => {
    const y = MARGIN + TALLEST - rows.length + i;
    [...row].forEach((mark, j) => {
      if (mark === "#") (piece ? pieces : letters).push([x + j, y]);
    });
  });
  x += rows[0]!.length + 1;
}

export const WIDTH = x - 1 + MARGIN;
export const HEIGHT = MARGIN + TALLEST + DEPTH + MARGIN;
const CAP_TOP = MARGIN + TALLEST - CAP;

/** Joins cells into horizontal strokes, which keeps the path short. */
function path(cells: Iterable<Cell>) {
  const rows = new Map<number, Set<number>>();
  for (const [cx, cy] of cells) rows.set(cy, (rows.get(cy) ?? new Set()).add(cx));
  let d = "";
  for (const [cy, row] of rows)
    for (const start of row) {
      if (row.has(start - 1)) continue;
      let end = start;
      while (row.has(end + 1)) end++;
      d += `M${start} ${cy}h${end - start + 1}v1h${start - end - 1}z`;
    }
  return d;
}

const all = [...letters, ...pieces];
const sunk = (cells: Cell[]) =>
  Array.from({ length: DEPTH }, (_, i) => cells.map(([cx, cy]): Cell => [cx, cy + i + 1])).flat();
const around = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [dx, dy] as const));

export const PATHS = {
  outline: path(
    [...all, ...sunk(all)].flatMap(([cx, cy]) =>
      around.map(([dx, dy]): Cell => [cx + dx, cy + dy]),
    ),
  ),
  letterDepth: path(sunk(letters)),
  pieceDepth: path(sunk(pieces)),
  letters: path(letters),
  /** The lower part of each letter, a shade deeper. */
  letterShade: path(letters.filter(([, cy]) => cy >= CAP_TOP + 8)),
  pieces: path(pieces),
  pieceShade: path(pieces.filter(([, cy]) => cy >= CAP_TOP + 8)),
};
