import { TIERS } from "@/types/content";

/** Half-extents of one tile's diamond, and how thick the board looks. */
const HALF_W = 40;
const HALF_H = 23;
const THICKNESS = 15;

const PATH_LANE = 2;
const LANES = 5;
const FIRST_ROW = -4;
const LAST_ROW = TIERS.length + 4;

export type Point = { x: number; y: number };

/** Rows run up and to the right along the climb; lanes run down and to the right. */
const tileCenter = (row: number, lane: number): Point => ({
  x: (row + lane) * HALF_W,
  y: (lane - row) * HALF_H,
});
/** Step 0 is the start; steps 1 to 6 are the pieces in order. */
export const stepCenter = (step: number): Point => tileCenter(step, PATH_LANE);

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

const tiles = new Map<string, [number, number]>();
for (let row = FIRST_ROW; row <= LAST_ROW; row++) {
  for (let lane = 0; lane < LANES; lane++)
    if (!GAPS.has(`${row},${lane}`)) tiles.set(`${row},${lane}`, [row, lane]);
}
for (const [row, lane] of OUTLIERS) tiles.set(`${row},${lane}`, [row, lane]);

export const diamond = ({ x, y }: Point, scale = 1) =>
  `M${x} ${y - HALF_H * scale}L${x + HALF_W * scale} ${y}L${x} ${y + HALF_H * scale}L${x - HALF_W * scale} ${y}Z`;

/** The whole board merged into a handful of paths, so it costs six nodes instead of dozens. */
export const BOARD = (() => {
  const paths = {
    ivoryTop: "",
    mossTop: "",
    ivoryLeft: "",
    mossLeft: "",
    ivoryRight: "",
    mossRight: "",
  };
  for (const [row, lane] of tiles.values()) {
    const c = tileCenter(row, lane);
    const tone = (row + lane) % 2 === 0 ? "ivory" : "moss";
    paths[`${tone}Top`] += diamond(c);
    if (!tiles.has(`${row - 1},${lane}`)) {
      paths[`${tone}Left`] +=
        `M${c.x - HALF_W} ${c.y}L${c.x} ${c.y + HALF_H}v${THICKNESS}L${c.x - HALF_W} ${c.y + THICKNESS}Z`;
    }
    if (!tiles.has(`${row},${lane + 1}`)) {
      paths[`${tone}Right`] +=
        `M${c.x} ${c.y + HALF_H}L${c.x + HALF_W} ${c.y}v${THICKNESS}L${c.x} ${c.y + HALF_H + THICKNESS}Z`;
    }
  }
  return paths;
})();

/** Frames the seven path tiles and the tallest piece. The rest of the board bleeds past the edge. */
export const VIEW_BOX = "30 -205 380 290";
