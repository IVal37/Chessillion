/**
 * Draws the pixel art of the climb: the board, the square that lights up, the pieces and the sky.
 * Run with `npm run art:climb` after a change. The output is checked in.
 */
import { mkdirSync } from "node:fs";
import { BOUNDS, hasTile, isStep, PIECE_BOX, tiles } from "../components/progression/geometry";
import { TIERS, type Tier } from "../types/content";
import { dither, Picture, radiusAt, random, type Profile, type Shades } from "./pixels";

type Wood = Shades & { top: string };

/** Boxwood for the piece that climbs, old ivory for the ones that wait. */
const BOXWOOD: Wood = {
  line: "#2a1c0c",
  dark: "#a8741f",
  mid: "#e6ae47",
  light: "#ffe9a8",
  top: "#f7cf78",
};
const IVORY: Wood = {
  line: "#4b4a34",
  dark: "#958c6d",
  mid: "#c4bb99",
  light: "#ece5cc",
  top: "#d9d1b2",
};

const FOOT: Profile = [
  [0, 22],
  [6, 22],
  [6.1, 17.5],
  [10, 17.5],
  [10.1, 14],
];
/** The turned part of each piece, from the ground up. */
const BODIES: Record<Tier, Profile> = {
  pawn: [
    [0, 18],
    [6, 18],
    [6.1, 14.5],
    [10, 14.5],
    [10.1, 11],
    [18, 7],
    [30, 5.5],
    [30.1, 10],
    [33, 10],
    [33.1, 6],
    [36, 9],
    [41, 11.5],
    [46, 11.5],
    [51, 9],
    [54, 5.5],
    [55, 3],
  ],
  knight: FOOT.slice(0, 4),
  bishop: [
    ...FOOT,
    [20, 8.5],
    [42, 5.5],
    [42.1, 11.5],
    [45, 11.5],
    [45.1, 7],
    [49, 7],
    [58, 10.5],
    [64, 10],
    [74, 5],
    [79, 2],
    [79.1, 3.5],
    [84, 3.5],
    [85, 2],
  ],
  rook: [...FOOT, [22, 11], [45, 10], [45.1, 14.5], [48, 14.5], [48.1, 13], [62, 14.5]],
  queen: [
    ...FOOT,
    [22, 9],
    [54, 6],
    [54.1, 12.5],
    [57, 12.5],
    [57.1, 8.5],
    [60, 8.5],
    [60.1, 7],
    [66, 7.5],
    [78, 14],
  ],
  king: [
    ...FOOT,
    [22, 9.5],
    [56, 6.5],
    [56.1, 13],
    [59, 13],
    [59.1, 9],
    [62, 9],
    [62.1, 7.5],
    [68, 8],
    [81, 13.5],
    [83, 13.5],
    [83.1, 9],
    [87, 7.5],
    [90, 3],
  ],
};

/** The knight's head, seen from the side. */
const HEAD: [number, number][] = [
  [-14, 9],
  [-17, 24],
  [-17, 40],
  [-14, 53],
  [-8, 62],
  [-6, 79],
  [1, 71],
  [10, 68],
  [16, 63],
  [20, 54],
  [27, 44],
  [26, 37],
  [21, 35],
  [12, 39],
  [6, 38],
  [6, 34],
  [10, 26],
  [14, 17],
  [14, 9],
];

const inHead = (x: number, y: number) => {
  let hit = false;
  for (let i = 0, j = HEAD.length - 1; i < HEAD.length; j = i++) {
    const [xi, yi] = HEAD[i]!;
    const [xj, yj] = HEAD[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

/** Light falls from the left, with only a narrow dithered seam between two tones. */
const tone = (t: number, x: number, y: number, w: Wood) => {
  if (t < -0.05) return dither(x, y, (-0.22 - t) * 5) ? w.light : w.mid;
  return dither(x, y, (t - 0.22) * 4) ? w.dark : w.mid;
};

/** `k` is art pixels per unit: the profiles above are in units. */
function piece(p: Picture, tier: Tier, cx: number, base: number, k: number, w: Wood) {
  const art = new Map<string, string>();
  const put = (x: number, y: number, colour: string) => art.set(`${x},${y}`, colour);
  const body = BODIES[tier];
  const top = Math.round(body.at(-1)![0] * k);
  const radius = (h: number) => Math.max(0, radiusAt(body, h / k) * k);
  // Slices of a round body seen from above, stacked from the ground up.
  for (let h = 0; h <= top; h++) {
    const r = radius(h);
    const open = h === top || r - radius(h + 1) > 1.1;
    const collar = h > 0 && r - radius(h - 1) > 1.1;
    for (let dy = -Math.ceil(r / 2); dy <= Math.ceil(r / 2); dy++)
      for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
        if (Math.hypot(dx, dy * 2) > r + 0.3) continue;
        const x = cx + dx;
        const y = base - h + dy;
        const side = tone(dx / (r + 0.5), x, y, w);
        put(x, y, collar ? w.dark : open && Math.hypot(dx, dy * 2) < r - 1 ? w.top : side);
      }
  }
  const at = (x: number, h: number) => [cx + Math.round(x * k), base - Math.round(h * k)] as const;
  const dot = (x: number, h: number, size: number, colour: string) => {
    const [X, Y] = at(x, h);
    const s = Math.max(1, Math.round(size * k));
    for (let j = 0; j < s; j++)
      for (let i = 0; i < s; i++) put(X + i - (s >> 1), Y + j - (s >> 1), colour);
  };

  if (tier === "knight") {
    for (let y = 0; y <= 82 * k; y++)
      for (let x = Math.floor(-20 * k); x <= 30 * k; x++)
        if (inHead((x + 0.01) / k, (y + 0.5) / k)) {
          // The neck is lit like a column. The face turns away from the light.
          const t = (x / k + 1) / 17 - (y / k > 46 ? 0.12 : 0);
          put(cx + x, base - y, tone(t, cx + x, base - y, w));
        }
    for (let h = 18; h < 60; h += 1 / k) dot(-12.5 + Math.max(0, h - 46) * 0.45, h, 1.6, w.dark);
    dot(9, 57, 3.4, w.line);
    dot(23, 43, 1.8, w.line);
    for (let x = 17; x < 25; x += 1 / k) dot(x, 39.5, 1, w.line);
  }
  if (tier === "bishop") for (let i = 0; i < 12; i += 0.5) dot(1.5 + i * 0.55, 60 + i, 2, w.line);
  if (tier === "rook") {
    // A hollow top, with battlements around it.
    const [, y0] = at(0, 62);
    for (let dy = -8; dy <= 8; dy++)
      for (let dx = -16; dx <= 16; dx++)
        if (Math.hypot(dx, dy * 2) < 10.5 * k) put(cx + dx, y0 + dy, w.line);
    const tooth = (x: number, h: number) => {
      const [X, Y] = at(x, h);
      const half = Math.round(2.8 * k);
      for (let j = 0; j < Math.round(7 * k); j++)
        for (let i = -half; i <= half; i++)
          put(X + i, Y - j, j >= Math.round(5.5 * k) ? w.top : tone(x / 15, X + i, Y - j, w));
    };
    for (const [x, h] of [
      [0, 68],
      [-11.5, 64.5],
      [11.5, 64.5],
      [-7, 57],
      [7, 57],
    ] as const)
      tooth(x, h);
  }
  if (tier === "queen") {
    for (const [x, h] of [
      [-6.5, 84],
      [6.5, 84],
      [-13, 80],
      [13, 80],
      [0, 76],
    ] as const) {
      for (let i = 0; i < 7; i += 0.5)
        for (let dx = -3 + i * 0.35; dx <= 3 - i * 0.35; dx += 0.5) {
          const [X, Y] = at(x * (1 + i * 0.02) + dx, h - 3 + i);
          put(X, Y, tone(x / 14, X, Y, w));
        }
      dot(x * 1.14, h + 6, 4.2, x > 5 ? w.mid : w.light);
    }
  }
  if (tier === "king") {
    const bar = (x0: number, x1: number, h0: number, h1: number) => {
      const [X0, Y0] = at(x0, h0);
      const [X1, Y1] = at(x1, h1);
      for (let y = Y1; y <= Y0; y++)
        for (let x = X0; x <= X1; x++) put(x, y, x > cx ? w.mid : w.light);
    };
    bar(-1.9, 1.9, 89, 105);
    bar(-6.5, 6.5, 95.5, 99.5);
  }

  for (const key of [...art.keys()]) {
    const [x, y] = key.split(",").map(Number) as [number, number];
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const)
      if (!art.has(`${x + dx},${y + dy}`)) p.set(x + dx, y + dy, w.line);
  }
  for (const [key, colour] of art) {
    const [x, y] = key.split(",").map(Number) as [number, number];
    p.set(x, y, colour);
  }
}

/** Calls back for each pixel of a tile's top face, with 0 at its centre and 1 at its edge. */
function face(tile: number, each: (dx: number, dy: number, reach: number) => void) {
  const half = tile / 2;
  for (let dy = -half; dy < half; dy++)
    for (let dx = -tile; dx < tile; dx++) {
      const reach = Math.abs(dx + 0.5) / tile + Math.abs(dy + 0.5) / half;
      if (reach <= 1) each(dx, dy, reach);
    }
}

function board(tile: number) {
  const half = tile / 2;
  const thick = Math.round(tile / 3);
  const p = new Picture((BOUNDS.right - BOUNDS.left) * tile, (BOUNDS.bottom - BOUNDS.top) * half);
  const line = 1.7 / half;
  for (const [row, lane] of tiles) {
    const x = (row + lane - BOUNDS.left) * tile;
    const y = (lane - row - BOUNDS.top) * half;
    const ivory = (row + lane) % 2 === 0;
    for (let dx = -tile; dx < tile; dx++) {
      const left = dx < 0;
      if (left ? hasTile(row - 1, lane) : hasTile(row, lane + 1)) continue;
      const lip = Math.round(half * (1 - Math.abs(dx + 0.5) / tile));
      const [lit, dim] = left
        ? ivory
          ? ["#b9b096", "#a39a7e"]
          : ["#4b5f45", "#405339"]
        : ivory
          ? ["#968d74", "#7f7860"]
          : ["#394a35", "#2f3f2d"];
      for (let i = -1; i < thick; i++)
        p.set(x + dx, y + lip + i, dither(x + dx, y + lip + i, i / thick - 0.2) ? dim! : lit!);
    }
    face(tile, (dx, dy, reach) => {
      const X = x + dx;
      const Y = y + dy;
      const speck = dither(X, Y, 0.1 + dx / tile / 7);
      let colour = ivory ? (speck ? "#e2dabf" : "#f1ebdc") : speck ? "#658a60" : "#70946a";
      if (!ivory && reach > 1 - line) colour = "#658a60";
      if (isStep(row, lane)) {
        colour = reach > 1 - line * 1.4 ? "#96722f" : "#bd984c";
        if (reach > 0.7 && reach < 0.7 + line) colour = "#dcc07c";
      }
      p.set(X, Y, colour);
    });
  }
  return p;
}

function lit(tile: number) {
  const p = new Picture(tile * 2, tile);
  const line = 1.7 / (tile / 2);
  face(tile, (dx, dy, reach) => {
    let colour = reach > 1 - line * 1.4 ? "#c98a22" : "#ffc651";
    if (reach > 0.7 && reach < 0.7 + line) colour = "#fff3c4";
    p.set(tile + dx, tile / 2 + dy, colour);
  });
  return p;
}

/** The light under a piece that has arrived. */
function ring(tile: number) {
  const p = new Picture(tile * 3, tile * 1.5);
  const [cx, cy] = [tile * 1.5, tile * 0.75];
  const r = tile * 1.3;
  for (let y = 0; y < p.height; y++)
    for (let x = 0; x < p.width; x++) {
      const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 2);
      if (d < r && d > r - tile / 14) p.set(x, y, "#ffc651");
      else if (d < r && dither(x, y, (1 - d / r) * 1.1)) p.set(x, y, "#ffe9a8");
    }
  return p;
}

function pieces(tile: number) {
  const width = PIECE_BOX.width * tile;
  const height = PIECE_BOX.height * tile;
  const p = new Picture(width * TIERS.length, height * 2);
  [BOXWOOD, IVORY].forEach((wood, row) =>
    TIERS.forEach((tier, i) =>
      piece(
        p,
        tier,
        width * i + width / 2,
        height * row + PIECE_BOX.foot * tile,
        tile * 0.0208,
        wood,
      ),
    ),
  );
  return p;
}

/** Repeats sideways. Dithers into the plain green that continues below it. */
function sky() {
  const p = new Picture(480, 240);
  const next = random(5);
  for (let y = 0; y < p.height; y++)
    for (let x = 0; x < p.width; x++)
      p.set(x, y, dither(x, y, 1 - (y / p.height) * 1.1) ? "#182a20" : "#213a2d");
  for (let i = 0; i < 26; i++)
    p.set(Math.floor(next() * 480), 14 + Math.floor(next() * 190), i % 3 ? "#8ea287" : "#f5f0e4");
  return p;
}

const OUT = "app/climb";
mkdirSync(OUT, { recursive: true });
for (const [size, tile] of [
  ["large", 48],
  ["small", 24],
] as const) {
  board(tile).save(`${OUT}/board-${size}.png`);
  lit(tile).save(`${OUT}/lit-${size}.png`);
  ring(tile).save(`${OUT}/ring-${size}.png`);
  pieces(tile).save(`${OUT}/pieces-${size}.png`);
}
sky().save(`${OUT}/sky.png`);
