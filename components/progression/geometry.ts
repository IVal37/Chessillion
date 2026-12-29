import { TIERS } from "@/types/content";

/**
 * The climb's board, seen from above at an angle. Lengths are in tiles: one unit is half a tile's
 * width, and a tile is half as tall as it is wide. The style sheet decides how large that is.
 */
const PATH_LANE = 2;
const LANES = 5;
const FIRST_ROW = -4;
const LAST_ROW = TIERS.length + 4;

export type Point = { x: number; y: number };

/** Rows run up and to the right along the climb; lanes run down and to the right. */
const tileCenter = (row: number, lane: number): Point => ({
  x: row + lane,
  y: (lane - row) / 2,
});
/** Step 0 is the start; steps 1 to 6 are the pieces in order. */
export const stepCenter = (step: number): Point => tileCenter(step, PATH_LANE);
export const isStep = (row: number, lane: number) =>
  lane === PATH_LANE && row >= 1 && row <= TIERS.length;

/** A few loose tiles outside the main lanes soften the edge, so it reads as a place and not a bar. */
const OUTLIERS: [number, number][] = [
  [-2, -1],
  [1, 5],
  [3, -1],
  [4, -1],
  [6, 5],
  [7, 5],
  [7, 6],
  [8, -1],
];
/** Missing corners at both ends of the board. */
const GAPS = new Set(["-4,0", "-4,4", "-4,3", "-3,4", "0,4", "10,0", "10,1", "10,4", "9,0"]);

/** From the back to the front, so that each can be drawn over the last. */
export const tiles: [row: number, lane: number][] = [...OUTLIERS];
for (let row = FIRST_ROW; row <= LAST_ROW; row++)
  for (let lane = 0; lane < LANES; lane++) if (!GAPS.has(`${row},${lane}`)) tiles.push([row, lane]);
tiles.sort(([r0, l0], [r1, l1]) => l0 - r0 - (l1 - r1));

const present = new Set(tiles.map(([row, lane]) => `${row},${lane}`));
export const hasTile = (row: number, lane: number) => present.has(`${row},${lane}`);

/** The edges of the board's picture. Vertical ones count half tiles, as rows and lanes do. */
export const BOUNDS = { left: -5, right: 14, top: -10, bottom: 8 };

/** One piece's place in the sheet of pieces. `foot` is how far down the middle of its base is. */
export const PIECE_BOX = { width: 1.25, height: 2.75, foot: 2.4375 };
