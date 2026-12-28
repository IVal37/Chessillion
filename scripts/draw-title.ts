/**
 * Draws the title screen's pixel art: a chessboard running up to a castle whose towers are the
 * back rank. Run with `npm run art:title` after a change. The output is checked in.
 */
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const WIDTH = 720;
const HEIGHT = 330;
/** Where the castle meets the board, measured from the top. */
const HORIZON = 190;
const CENTRE = WIDTH / 2;

type Shades = { line: string; dark: string; mid: string; light: string };
type Palette = {
  sky: string[];
  star: string | null;
  orb: string;
  orbShade: string;
  cloud: string;
  hills: string[];
  stone: Shades;
  wall: Shades;
  window: string;
  ivory: string;
  moss: string;
  path: string;
  pathLine: string;
  ground: string;
};

const NIGHT: Palette = {
  sky: ["#0f1a14", "#14241b", "#1b3226", "#264534", "#3b6047", "#6d8456", "#c2a45c", "#f0cf86"],
  star: "#f5f0e4",
  orb: "#f5f0e4",
  orbShade: "#d8cfae",
  cloud: "#2f5140",
  hills: ["#35543f", "#20382b", "#14261c"],
  stone: { line: "#14261c", dark: "#5d7059", mid: "#b3ac85", light: "#f5ecd0" },
  wall: { line: "#14261c", dark: "#3b5140", mid: "#6f7f62", light: "#a5a67f" },
  window: "#ffc651",
  ivory: "#d9d3b4",
  moss: "#4d6b4c",
  path: "#e0b04f",
  pathLine: "#a67a2c",
  ground: "#0f1a14",
};

const DAY: Palette = {
  sky: ["#2b6352", "#3f7a67", "#64a083", "#93bd9c", "#b4cfa9", "#d3dcb4", "#ecdfae", "#ffe3a0"],
  star: null,
  orb: "#fff6d8",
  orbShade: "#ffe9ae",
  cloud: "#e9efd3",
  hills: ["#8fb287", "#5f8a66", "#3d6a4c"],
  stone: { line: "#2c4a38", dark: "#a08f68", mid: "#dccfa3", light: "#fffbea" },
  wall: { line: "#2c4a38", dark: "#86835f", mid: "#b9b189", light: "#ded5ae" },
  window: "#7a5a24",
  ivory: "#f7f0d8",
  moss: "#6f9a68",
  path: "#f2b93f",
  pathLine: "#b98425",
  ground: "#1d3527",
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Ordered dithering: true for a share `amount` of the pixels. */
const dither = (x: number, y: number, amount: number) =>
  amount > (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16;

class Picture {
  private readonly data: Uint8Array;
  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.data = new Uint8Array(width * height * 4);
  }
  set(x: number, y: number, colour: string) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const at = (Math.floor(y) * this.width + Math.floor(x)) * 4;
    for (let i = 0; i < 3; i++)
      this.data[at + i] = Number.parseInt(colour.slice(1 + i * 2, 3 + i * 2), 16);
    this.data[at + 3] = 255;
  }
  rect(x: number, y: number, w: number, h: number, colour: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, colour);
  }
  save(path: string) {
    const rows = Buffer.alloc((this.width * 4 + 1) * this.height);
    for (let y = 0; y < this.height; y++)
      rows.set(
        this.data.subarray(y * this.width * 4, (y + 1) * this.width * 4),
        y * (this.width * 4 + 1) + 1,
      );
    const chunk = (type: string, body: Buffer) => {
      const out = Buffer.alloc(body.length + 12);
      out.writeUInt32BE(body.length, 0);
      out.write(type, 4, "latin1");
      body.copy(out, 8);
      out.writeUInt32BE(crc(out.subarray(4, body.length + 8)), body.length + 8);
      return out;
    };
    const head = Buffer.alloc(13);
    head.writeUInt32BE(this.width, 0);
    head.writeUInt32BE(this.height, 4);
    head.set([8, 6, 0, 0, 0], 8);
    writeFileSync(
      path,
      Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        chunk("IHDR", head),
        chunk("IDAT", deflateSync(rows, { level: 9 })),
        chunk("IEND", Buffer.alloc(0)),
      ]),
    );
  }
}

function crc(bytes: Uint8Array) {
  let c = ~0;
  for (const byte of bytes) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
}

/** Light falls from the left. `t` runs from -1 at the left edge to 1 at the right. */
const shade = (t: number, x: number, y: number, s: Shades) => {
  if (t < -0.15) return dither(x, y, (-0.15 - t) * 5) ? s.light : s.mid;
  return dither(x, y, (t - 0.1) * 2.6) ? s.dark : s.mid;
};

/** Heights and radii, from the ground up. Radii are interpolated between rows. */
type Profile = [height: number, radius: number][];

function radiusAt(profile: Profile, h: number) {
  for (let i = 1; i < profile.length; i++) {
    const [h0, r0] = profile[i - 1]!;
    const [h1, r1] = profile[i]!;
    if (h <= h1) return h1 === h0 ? r1 : r0 + ((r1 - r0) * (h - h0)) / (h1 - h0);
  }
  return -1;
}

/** A turned piece: every row is a slice of a round body, shaded and outlined. */
function turned(p: Picture, cx: number, base: number, profile: Profile, s: Shades) {
  const top = profile.at(-1)![0];
  const r = Array.from({ length: top + 1 }, (_, h) => Math.round(radiusAt(profile, h)));
  for (let h = 0; h <= top; h++) {
    const w = r[h]!;
    for (let x = -w - 1; x <= w + 1; x++) p.set(cx + x, base - h, s.line);
  }
  for (let x = -r[top]!; x <= r[top]!; x++) p.set(cx + x, base - top - 1, s.line);
  for (let h = 0; h <= top; h++) {
    const w = r[h]!;
    // The underside of every collar is in shadow, which separates it from the stem.
    const under = h > 0 && w - r[h - 1]! >= 2;
    for (let x = -w; x <= w; x++)
      p.set(cx + x, base - h, under ? s.dark : shade(x / (w + 0.5), cx + x, base - h, s));
  }
}

const FOOT: Profile = [
  [0, 11],
  [4, 11],
  [4.1, 9],
  [8, 9],
  [8.1, 8],
];

function window(p: Picture, x: number, y: number, c: Palette) {
  p.rect(x - 1, y, 3, 5, c.stone.line);
  p.rect(x, y + 1, 1, 3, c.window);
}

function rook(p: Picture, cx: number, base: number, c: Palette) {
  turned(p, cx, base, [...FOOT, [32, 6], [32.1, 9], [43, 9]], c.stone);
  for (const x of [-9, -2, 5]) {
    p.rect(cx + x - 1, base - 49, 7, 6, c.stone.line);
    p.rect(cx + x, base - 48, 5, 6, x < 0 ? c.stone.light : c.stone.mid);
    if (x > 0) p.rect(cx + x + 2, base - 48, 3, 6, c.stone.dark);
  }
  window(p, cx, base - 28, c);
}

function bishop(p: Picture, cx: number, base: number, c: Palette) {
  turned(
    p,
    cx,
    base,
    [
      ...FOOT,
      [38, 4],
      [38.1, 8],
      [40, 8],
      [40.1, 5],
      [43, 5],
      [48, 8],
      [52, 7],
      [57, 4],
      [60, 1],
      [60.1, 2],
      [63, 2],
    ],
    c.stone,
  );
  for (let i = 0; i < 6; i++) p.rect(cx + 1 + Math.floor(i / 2), base - 48 - i, 2, 1, c.stone.line);
  window(p, cx, base - 30, c);
}

function queen(p: Picture, cx: number, base: number, c: Palette) {
  turned(
    p,
    cx,
    base,
    [...FOOT, [48, 5], [48.1, 9], [51, 9], [51.1, 6], [55, 6], [64, 10]],
    c.stone,
  );
  for (const [x, h] of [
    [-10, 68],
    [-5, 70],
    [0, 72],
    [5, 70],
    [10, 68],
  ] as const) {
    p.rect(cx + x - 2, base - h - 1, 5, h - 62, c.stone.line);
    p.rect(cx + x - 1, base - h, 3, h - 62, x > 2 ? c.stone.mid : c.stone.light);
    p.rect(cx + x - 1, base - h, 3, 3, c.path);
  }
  window(p, cx, base - 40, c);
  window(p, cx, base - 28, c);
}

function king(p: Picture, cx: number, base: number, c: Palette) {
  turned(
    p,
    cx,
    base,
    [
      ...FOOT,
      [52, 5],
      [52.1, 9],
      [55, 9],
      [55.1, 6],
      [59, 6],
      [68, 10],
      [70, 10],
      [70.1, 7],
      [73, 5],
      [74, 3],
    ],
    c.stone,
  );
  p.rect(cx - 2, base - 88, 5, 14, c.stone.line);
  p.rect(cx - 5, base - 85, 11, 5, c.stone.line);
  p.rect(cx - 1, base - 87, 3, 13, c.path);
  p.rect(cx - 4, base - 84, 9, 3, c.path);
  window(p, cx, base - 44, c);
  window(p, cx, base - 32, c);
}

const KNIGHT: [number, number][] = [
  [-9, 8],
  [-11, 21],
  [-10, 32],
  [-6, 38],
  [-5, 44],
  [-4, 50],
  [0, 45],
  [7, 42],
  [11, 35],
  [16, 28],
  [16, 24],
  [13, 22],
  [9, 24],
  [4, 24],
  [3, 21],
  [6, 16],
  [9, 12],
  [9, 8],
];

function knight(p: Picture, cx: number, base: number, c: Palette, face: 1 | -1) {
  const inside = (x: number, y: number) => {
    let hit = false;
    for (let i = 0, j = KNIGHT.length - 1; i < KNIGHT.length; j = i++) {
      const [xi, yi] = KNIGHT[i]!;
      const [xj, yj] = KNIGHT[j]!;
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  const at = (x: number, h: number) => inside(x * face + 0.01, h + 0.5);
  for (let h = 5; h < 53; h++)
    for (let x = -19; x <= 19; x++)
      if (!at(x, h) && (at(x - 1, h) || at(x + 1, h) || at(x, h - 1) || at(x, h + 1)))
        p.set(cx + x, base - h, c.stone.line);
  for (let h = 5; h < 53; h++)
    for (let x = -19; x <= 19; x++)
      if (at(x, h)) p.set(cx + x, base - h, shade((x + 1) / 11, cx + x, base - h, c.stone));
  for (let h = 14; h < 40; h += 4) p.rect(cx - 8 * face, base - h, 2, 2, c.stone.dark);
  p.rect(cx + (face > 0 ? 5 : -6), base - 36, 2, 2, c.stone.line);
  turned(p, cx, base, FOOT.slice(0, 4), c.stone);
}

function wall(p: Picture, base: number, c: Palette) {
  const half = 98;
  const top = base - 15;
  for (let x = -half; x <= half; x++) {
    const tooth = Math.floor((x + half) / 5) % 2 === 0;
    const y0 = tooth ? top - 5 : top;
    p.set(CENTRE + x, y0 - 1, c.wall.line);
    for (let y = y0; y <= base; y++) {
      const brick = (y - top) % 4 === 3 || (x + half + ((y - top) >> 2) * 4) % 8 === 0;
      const colour = y === y0 ? c.wall.light : brick && y > top ? c.wall.dark : c.wall.mid;
      p.set(CENTRE + x, y, colour);
    }
    if (tooth !== (Math.floor((x + 1 + half) / 5) % 2 === 0))
      p.rect(CENTRE + x + (tooth ? 1 : 0), top - 5, 1, 5, c.wall.line);
  }
  // The gate, lit from inside.
  for (let y = 0; y < 17; y++) {
    const w = y < 10 ? 7 : Math.round(Math.sqrt(Math.max(0, 49 - (y - 10) ** 2)));
    p.rect(CENTRE - w - 1, base - y, w * 2 + 3, 1, c.wall.line);
    if (w > 1) p.rect(CENTRE - w + 1, base - y, w * 2 - 1, 1, c.window);
  }
}

/** Repeats exactly, so that the picture only changes when the drawing does. */
function random(seed: number) {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

function scene(c: Palette) {
  const p = new Picture(WIDTH, HEIGHT);
  const next = random(7);
  const bands = c.sky.length - 1;
  for (let y = 0; y < HORIZON; y++) {
    // Most of the colour change happens near the horizon.
    const t = Math.max(0, (y / HORIZON) ** 1.35) * bands;
    const band = Math.min(bands - 1, Math.floor(t));
    for (let x = 0; x < WIDTH; x++) p.set(x, y, c.sky[dither(x, y, t - band) ? band + 1 : band]!);
  }
  if (c.star)
    for (let i = 0; i < 150; i++) {
      const x = Math.floor(next() * WIDTH);
      const y = Math.floor(next() ** 1.6 * 110);
      // The menu sits here, and a star beside a word reads as punctuation.
      if (y < 34 && x > CENTRE - 215 && x < CENTRE - 20) continue;
      p.set(x, y, c.star);
      if (i % 12 === 0)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const)
          p.set(x + dx, y + dy, c.cloud);
    }
  const orb = { x: CENTRE + 182, y: 84, r: 17 };
  for (let y = -30; y <= 30; y++)
    for (let x = -30; x <= 30; x++) {
      const d = Math.hypot(x, y);
      if (d <= orb.r)
        p.set(orb.x + x, orb.y + y, Math.hypot(x + 5, y + 5) > orb.r + 1 ? c.orbShade : c.orb);
      else if (d < 29 && dither(orb.x + x, orb.y + y, (29 - d) / 34))
        p.set(orb.x + x, orb.y + y, c.cloud);
    }
  for (const [x, y, w] of [
    [-300, 92, 60],
    [-172, 74, 50],
    [-120, 116, 38],
    [118, 108, 58],
    [205, 62, 46],
    [270, 112, 64],
  ] as const) {
    p.rect(CENTRE + x, y, w, 3, c.cloud);
    p.rect(CENTRE + x + 6, y - 3, Math.round(w * 0.55), 3, c.cloud);
    p.rect(CENTRE + x + 12, y - 6, Math.round(w * 0.25), 3, c.cloud);
    p.rect(CENTRE + x - 8, y + 3, Math.round(w * 0.7), 2, c.cloud);
  }
  c.hills.forEach((colour, i) => {
    for (let x = 0; x < WIDTH; x++) {
      const d = Math.abs(x - CENTRE) / CENTRE;
      const rise = (18 - i * 5) * (0.35 + d * 1.9);
      const y =
        HORIZON - rise - Math.sin(x / (31 - i * 7) + i * 2) * 5 - Math.sin(x / 13 + i) * 2 + i * 3;
      p.rect(x, Math.round(y), 1, HORIZON + 4 - Math.round(y), colour);
    }
  });
  for (let i = 0; i < 90; i++) {
    const side = i % 2 ? 1 : -1;
    const x = CENTRE + side * Math.round(108 + next() * 250);
    const h = 9 + Math.floor(next() * 12);
    const foot = HORIZON + 1 - Math.floor(next() * 5);
    for (let y = 0; y < h; y++) {
      const w = Math.floor((y % 5) / 2 + y / 5);
      p.rect(x - w, foot - h + y, w * 2 + 1, 1, c.hills[2]!);
    }
  }

  const foot = HORIZON - 8;
  for (const side of [-1, 1] as const) {
    rook(p, CENTRE + side * 78, foot, c);
    knight(p, CENTRE + side * 56, foot, c, side);
    bishop(p, CENTRE + side * 35, foot, c);
  }
  queen(p, CENTRE - 13, foot, c);
  king(p, CENTRE + 13, foot, c);
  wall(p, HORIZON, c);

  board(p, c);
  return p;
}

/** One-point perspective: files meet at a point behind the gate. The middle file is the path. */
function board(p: Picture, c: Palette) {
  const eye = HORIZON - 16;
  const rowAt = (y: number) => Math.floor(330 / (y - eye) + 0.35);
  for (let y = HORIZON + 1; y < HEIGHT; y++) {
    const depth = 1 / (y - eye);
    const row = rowAt(y);
    const fade = Math.max(0, (y - HORIZON - 46) / 14);
    for (let x = 0; x < WIDTH; x++) {
      const u = (x + 0.5 - CENTRE) * depth * 1.05 + 0.5;
      const file = Math.floor(u);
      const edge = Math.min(u - file, file + 1 - u) < depth * 1.05 || row !== rowAt(y + 1);
      let colour = (row + file) % 2 === 0 ? c.ivory : c.moss;
      if (file === 0) colour = edge ? c.pathLine : c.path;
      const side = Math.abs(x - CENTRE) / CENTRE;
      p.set(x, y, dither(x, y, fade + Math.max(0, side - 0.72) * 2.2) ? c.ground : colour);
    }
  }
}

function pawn() {
  const p = new Picture(21, 28);
  const gold = { line: "#2a1c0c", dark: "#a8741f", mid: "#eab03f", light: "#ffe9a8" };
  const body: Profile = [
    [0, 8],
    [2, 8],
    [2.1, 6],
    [4, 6],
    [4.1, 5],
    [12, 3],
    [12.1, 5],
    [14, 5],
    [14.1, 4],
    [16, 6],
    [21, 6],
    [23, 4],
    [24, 2],
  ];
  turned(p, 10, 26, body, gold);
  // Two eyes make it a character.
  p.rect(7, 6, 2, 3, gold.line);
  p.rect(12, 6, 2, 3, gold.line);
  return p;
}

scene(NIGHT).save("app/title/night.png");
scene(DAY).save("app/title/day.png");
pawn().save("app/title/pawn.png");
