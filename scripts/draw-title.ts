/**
 * Draws the title screen's pixel art: a chessboard running up to a castle whose towers are the
 * back rank, and the gate close up for the walk inside. Run with `npm run art:title` after a
 * change. The output is checked in.
 */
import { DAY, floorColour, GOLD, NIGHT, WOOD, type Palette } from "./castle";
import { dither, Picture, random, shade, turned, type Profile } from "./pixels";

const WIDTH = 720;
const HEIGHT = 330;
/** Where the castle meets the board, measured from the top. */
const HORIZON = 190;
const CENTRE = WIDTH / 2;
/** The height of the eye, where the lines of the board meet. */
const EYE = HORIZON - 16;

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

function board(p: Picture, c: Palette) {
  for (let y = HORIZON + 1; y < HEIGHT; y++) {
    const fade = Math.max(0, (y - HORIZON - 46) / 14);
    for (let x = 0; x < WIDTH; x++) {
      const side = Math.abs(x - CENTRE) / CENTRE;
      const faded = dither(x, y, fade + Math.max(0, side - 0.72) * 2.2);
      p.set(x, y, faded ? c.ground : floorColour(x + 0.5 - CENTRE, y - EYE, c));
    }
  }
}

const PAWN: Profile = [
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

function pawn() {
  const p = new Picture(21, 28);
  turned(p, 10, 26, PAWN, GOLD);
  // Two eyes make it a character.
  p.rect(7, 6, 2, 3, GOLD.line);
  p.rect(12, 6, 2, 3, GOLD.line);
  return p;
}

/** The same pawn from behind, three times as fine, because the camera comes closer. */
function pawnBack() {
  const p = new Picture(63, 84);
  const fine = PAWN.map(([h, r]): [number, number] => [h * 3, r * 3 + 1]);
  turned(p, 31, 80, fine, GOLD);
  return p;
}

/** How much finer the close-up of the gate is than the scene around it. */
const FINE = 12;
/** What the close-up shows, in pixels of the scene. `CLOSE_UP` in components/game/gate.ts must match. */
const CLOSE = { x: CENTRE - 92, y: HORIZON - 49, width: 184, height: 76 };
const ARCH = { radius: 7, spring: HORIZON - 9, foot: HORIZON + 1 };

/** How far a point is inside the arch of the gate. Negative outside. */
const insideArch = (x: number, y: number) =>
  ARCH.radius - (y > ARCH.spring ? Math.abs(x) : Math.hypot(x, y - ARCH.spring));

function closeUp(c: Palette) {
  const p = new Picture(CLOSE.width * FINE, CLOSE.height * FINE);
  const at = (x: number) => Math.round((x - CLOSE.x) * FINE);
  const down = (y: number) => Math.round((y - CLOSE.y) * FINE);
  const scaled = (profile: Profile) =>
    profile.map(([h, r]): [number, number] => [h * FINE, (r + 0.5) * FINE]);
  // The feet of the queen and the king, behind the wall.
  for (const [x, collar] of [
    [-13, 48],
    [13, 52],
  ] as const) {
    const foot = down(HORIZON - 7);
    turned(p, at(CENTRE + x + 0.5), foot, scaled([...FOOT, [collar, 5]]), c.stone);
    for (const h of [28, 40]) {
      if (x > 0 && h === 28) continue;
      p.rect(at(CENTRE + x - 1), foot - h * FINE, 3 * FINE, 5 * FINE, c.stone.line);
      p.rect(at(CENTRE + x) - 4, foot - (h - 1) * FINE + 4, 20, 3 * FINE, c.window);
    }
  }
  const next = random(11);
  const tones = Array.from({ length: 400 }, () => next());
  const top = HORIZON - 15;
  for (let j = 0; j < p.height; j++)
    for (let i = 0; i < p.width; i++) {
      const x = CLOSE.x + (i + 0.5) / FINE - CENTRE;
      const y = CLOSE.y + (j + 0.5) / FINE;
      if (y >= ARCH.foot) {
        p.set(i, j, floorColour(x, y - EYE, c, 0.3));
        continue;
      }
      const tooth = Math.floor((x + 98) / 5) % 2 === 0;
      const edge = tooth ? top - 5 : top;
      const depth = insideArch(x, y);
      if (y < edge - 0.5 && depth < -3.35) continue;
      if (depth > 0) p.set(i, j, inside(x, y, depth, i, j));
      else if (depth > -0.5) p.set(i, j, c.wall.line);
      else if (depth > -3) p.set(i, j, archStone(x, y, depth, i, j, c));
      else if (depth > -3.35 || y < edge) p.set(i, j, c.wall.line);
      else {
        const row = Math.floor((y - top + 100) / 4);
        const along = x + 98 + row * 4 + 0.5;
        const [bx, by] = [((along % 8) + 8) % 8, (y - top + 100) % 4];
        const tone = tones[(row * 31 + Math.floor(along / 8) * 7) % 400]!;
        const slit = (x + 98) % 5;
        let colour = tone < 0.18 ? c.wall.dark : c.wall.mid;
        if (tone < 0.18 && !dither(i, j, 0.4)) colour = c.wall.mid;
        if (tone > 0.8 && dither(i, j, 0.3)) colour = c.wall.light;
        if (by < 0.3 || bx < 0.25) colour = c.wall.light;
        if (by > 3.4 || bx > 7.5) colour = c.wall.dark;
        if (y < edge + 0.9) colour = c.wall.light;
        if (y < top && (slit < 0.35 || slit > 4.65)) colour = c.wall.line;
        // The gate casts its shadow on the wall beside it.
        if (depth > -4.4 && dither(i, j, 0.5)) colour = c.wall.dark;
        p.set(i, j, colour);
      }
    }
  return p;
}

/** The ring of wedge-shaped stones round the gate. */
function archStone(x: number, y: number, depth: number, i: number, j: number, c: Palette) {
  const straight = y > ARCH.spring;
  const turn = straight
    ? (y - ARCH.spring) / 3.4
    : ((Math.atan2(ARCH.spring - y, x) / Math.PI) * 9) % 1;
  const seam = straight ? turn % 1 : turn;
  if (seam < 0.09) return c.wall.line;
  if (depth < -2.6) return c.stone.dark;
  return shade(x / 9, i, j, c.stone);
}

/** The hall glimpsed through the gate: torchlight, and the path running on. */
function inside(x: number, y: number, depth: number, i: number, j: number) {
  const back = ARCH.foot - 5;
  // The thickness of the wall, seen on both sides and above.
  if (depth < 0.9) return dither(i, j, 0.5) ? "#2a1c0c" : "#1a1a10";
  if (y > back) {
    const dark = { ivory: "#a87a38", moss: "#5f4a22", path: "#eab03f", pathLine: "#a8741f" };
    return floorColour(x, y - EYE, dark, 0.2);
  }
  if (y > back - 0.4) return "#2a1c0c";
  const light = Math.max(...[-3.6, 3.6].map((t) => 1.15 - Math.hypot(x - t, y - (back - 5)) / 5));
  for (const t of [-3.6, 3.6]) {
    const [dx, dy] = [Math.abs(x - t), y - (back - 5)];
    if (dx < 0.45 - Math.max(0, -dy) * 0.3 && dy > -1.3 && dy < 0.3) return "#fff3bf";
    if (dx < 0.2 && dy >= 0.3 && dy < 2) return "#2a1c0c";
  }
  const brick = (y * 1.1) % 1 < 0.14 || (x + 40 + (Math.floor(y * 1.1) % 2) * 0.9) % 1.8 < 0.12;
  if (dither(i, j, light)) return brick ? "#a8741f" : "#c98f34";
  return brick ? "#3d2a10" : "#6b4a1e";
}

/** Both leaves of the gate, closed. */
function doors() {
  const width = ARCH.radius * 2 * FINE;
  const height = (ARCH.radius + 10) * FINE;
  const p = new Picture(width, height);
  const iron = { dark: "#101c15", mid: "#22382c", light: "#48634f" };
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const x = (i + 0.5) / FINE - ARCH.radius;
      const y = ARCH.foot - (height - j - 0.5) / FINE;
      const depth = insideArch(x, y);
      if (depth <= 0) continue;
      const plank = Math.abs(x) % 1.75;
      const grain = Math.sin(y * 2.1 + Math.floor(Math.abs(x) / 1.75) * 9 + x * 3);
      let colour = dither(i, j, 0.3 + grain * 0.35) ? WOOD.dark : WOOD.mid;
      if (plank < 0.17) colour = WOOD.light;
      if (plank > 1.55) colour = WOOD.line;
      if (depth < 0.55) colour = iron.mid;
      for (const band of [181.2, 187.2]) {
        const d = y - band;
        if (d > 0 && d < 1.3) {
          colour = d < 0.2 ? iron.light : d > 1.1 ? iron.dark : iron.mid;
          if (Math.hypot(plank - 0.87, d - 0.65) < 0.33) colour = GOLD.mid;
        }
      }
      const ring = Math.hypot(Math.abs(x) - 1.35, y - 184.9);
      if (ring < 0.85 && ring > 0.5) colour = GOLD.mid;
      if (Math.abs(x) < 0.12) colour = "#0d1711";
      p.set(i, j, colour);
    }
  return p;
}

scene(NIGHT).save("app/title/night.png");
scene(DAY).save("app/title/day.png");
closeUp(NIGHT).save("app/title/gate-night.png");
closeUp(DAY).save("app/title/gate-day.png");
doors().save("app/title/doors.png");
pawn().save("app/title/pawn.png");
pawnBack().save("app/title/pawn-back.png");
