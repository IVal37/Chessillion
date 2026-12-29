/**
 * Draws the pixel art of the hall inside the castle, where the questions are asked. Run with
 * `npm run art:hall` after a change. The output is checked in.
 */
import { mkdirSync } from "node:fs";
import { DAY, floorColour, NIGHT, WOOD, type Palette } from "./castle";
import { dither, Picture, random } from "./pixels";

const OUT = "app/hall";

/** Bricks that repeat in both directions. */
function wall({ hall: { stone } }: Palette) {
  const [BRICK, COURSE, COLUMNS, ROWS] = [24, 11, 8, 12];
  const p = new Picture(BRICK * COLUMNS, COURSE * ROWS);
  const next = random(23);
  const tones = Array.from({ length: COLUMNS * ROWS }, () => next());
  for (let y = 0; y < p.height; y++)
    for (let x = 0; x < p.width; x++) {
      const row = Math.floor(y / COURSE);
      const along = (x + (row % 2) * (BRICK / 2)) % p.width;
      const [bx, by] = [along % BRICK, y % COURSE];
      const tone = tones[row * COLUMNS + Math.floor(along / BRICK)]!;
      let colour = stone.mid;
      if (tone < 0.22) colour = stone.dark;
      else if (tone < 0.36 && dither(x, y, 0.5)) colour = stone.dark;
      else if (tone > 0.9) colour = stone.light;
      if (by === 1 && tone >= 0.22) colour = stone.light;
      if (by === 0 || bx === 0) colour = stone.line;
      p.set(x, y, colour);
    }
  return p;
}

/** The foot of the wall and the chequered floor, with the path from outside running on. */
function floor(c: Palette) {
  const p = new Picture(1280, 76);
  const SKIRT = 7;
  for (let y = 0; y < p.height; y++)
    for (let x = 0; x < p.width; x++) {
      if (y < SKIRT) {
        p.set(x, y, y === 1 ? c.wall.mid : c.wall.line);
        continue;
      }
      const colour = floorColour(x + 0.5 - p.width / 2, y - SKIRT + 17, { ...c, ...c.hall });
      // The wall's shadow falls on the first tiles.
      p.set(x, y, y < SKIRT + 5 && dither(x, y, 0.75 - (y - SKIRT) / 8) ? c.wall.line : colour);
    }
  return p;
}

/** A row of small arches that carries the ceiling. */
function cornice(c: Palette) {
  const p = new Picture(20, 14);
  for (let y = 0; y < p.height; y++)
    for (let x = 0; x < p.width; x++) {
      const dx = x + 0.5 - 10;
      const open = y > 10 ? Math.abs(dx) < 7 : Math.hypot(dx, y - 11) < 7;
      if (open) continue;
      const rim = y > 10 ? Math.abs(dx) < 8 : Math.hypot(dx, y - 11) < 8;
      let colour = "#14261c";
      if (rim) colour = c.wall.dark;
      if (y === 13) colour = "#0d1711";
      p.set(x, y, colour);
    }
  return p;
}

const WINDOW = { width: 44, height: 78 };

/** An arched window. The evening or morning sky shows through, with the sun or the moon. */
function window(c: Palette, orb: boolean) {
  const p = new Picture(WINDOW.width, WINDOW.height);
  const cx = WINDOW.width / 2;
  const spring = 21;
  const sill = WINDOW.height - 7;
  const { stone } = c;
  for (let y = 0; y < sill; y++)
    for (let x = 0; x < p.width; x++) {
      const dx = x + 0.5 - cx;
      const reach = y < spring ? Math.hypot(dx, y + 0.5 - spring) : Math.abs(dx);
      if (reach > 20) continue;
      if (reach > 19) p.set(x, y, stone.line);
      else if (reach > 15) {
        const seam =
          y < spring
            ? ((Math.atan2(spring - y, dx) / Math.PI) * 7) % 1 < 0.09
            : (y - spring) % 10 === 0;
        p.set(
          x,
          y,
          seam ? stone.line : dx < 0 ? stone.light : dither(x, y, 0.5) ? stone.dark : stone.mid,
        );
      } else if (reach > 14) p.set(x, y, stone.line);
      else {
        const t = (y / (sill - 14)) ** 1.2 * (c.sky.length - 1);
        const band = Math.max(0, Math.min(c.sky.length - 2, Math.floor(t)));
        let colour = c.sky[dither(x, y, t - band) ? band + 1 : band]!;
        if (orb) {
          const d = Math.hypot(x - 27, y - 22);
          if (d < 7.5) colour = Math.hypot(x - 25, y - 20) > 7.5 ? c.orbShade : c.orb;
        } else if (
          c.star &&
          ((x === 14 && y === 17) || (x === 28 && y === 12) || (x === 31 && y === 30))
        )
          colour = c.star;
        c.hills.forEach((hill, i) => {
          const top = sill - 17 + i * 5 - Math.sin(x / (9 - i * 2) + (orb ? 2 : 0) + i) * 3;
          if (y > top) colour = hill;
        });
        if (Math.abs(dx) < 1 || (y - spring + 1) % 16 === 0) colour = stone.line;
        p.set(x, y, colour);
      }
    }
  p.rect(0, sill, p.width, 7, stone.line);
  p.rect(1, sill + 1, p.width - 2, 4, stone.mid);
  p.rect(1, sill + 1, p.width - 2, 1, stone.light);
  p.rect(1, sill + 4, p.width - 2, 1, stone.dark);
  return p;
}

const FRAMES = 4;
/** A burning torch, one frame beside the next. */
function torch() {
  const [W, H] = [17, 42];
  const p = new Picture(W * FRAMES, H);
  for (let f = 0; f < FRAMES; f++) {
    const x0 = f * W;
    const sway = [0, 1, 0, -1][f]!;
    const height = [15, 17, 16, 14][f]!;
    for (let h = 0; h < height; h++) {
      const w = Math.round(4.6 * Math.sin(Math.PI * Math.min(1, 0.32 + (h / height) * 0.68)));
      const lean = Math.round((sway * h) / 6);
      for (let x = -w; x <= w; x++) {
        const core = Math.abs(x) / (w + 0.5) + h / height;
        const colour = core < 0.6 ? "#fff3bf" : core < 1 ? "#ffc651" : "#e8742c";
        p.set(x0 + 8 + x + lean, 18 - h, colour);
      }
    }
    p.rect(x0 + 2, 18, 13, 6, "#0d1711");
    p.rect(x0 + 3, 19, 11, 2, "#a5a67f");
    p.rect(x0 + 3, 21, 11, 2, "#5d7059");
    p.rect(x0 + 6, 24, 5, 17, WOOD.line);
    p.rect(x0 + 7, 24, 1, 16, WOOD.light);
    p.rect(x0 + 8, 24, 2, 16, WOOD.dark);
    p.rect(x0 + 5, 30, 7, 3, "#0d1711");
    p.rect(x0 + 6, 31, 5, 1, "#a5a67f");
  }
  return p;
}

/** Torchlight on the wall. See-through between its dots. */
function glow(colour: string, strength: number) {
  const SIZE = 104;
  const p = new Picture(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const d = Math.hypot(x + 0.5 - SIZE / 2, y + 0.5 - SIZE / 2) / (SIZE / 2);
      if (dither(x, y, (1 - d) * strength)) p.set(x, y, colour);
    }
  return p;
}

mkdirSync(OUT, { recursive: true });
for (const [name, c] of [
  ["night", NIGHT],
  ["day", DAY],
] as const) {
  wall(c).save(`${OUT}/wall-${name}.png`);
  floor(c).save(`${OUT}/floor-${name}.png`);
  cornice(c).save(`${OUT}/cornice-${name}.png`);
  window(c, false).save(`${OUT}/window-left-${name}.png`);
  window(c, true).save(`${OUT}/window-right-${name}.png`);
}
torch().save(`${OUT}/torch.png`);
glow("#8a7434", 0.85).save(`${OUT}/glow-night.png`);
glow("#e6cf8a", 0.7).save(`${OUT}/glow-day.png`);
