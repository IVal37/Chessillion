/** What the pixel art scripts share: a picture that saves itself as a PNG, dithering and shading. */
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

export type Shades = { line: string; dark: string; mid: string; light: string };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Ordered dithering: true for a share `amount` of the pixels. */
export const dither = (x: number, y: number, amount: number) =>
  amount > (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16;

export class Picture {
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
export const shade = (t: number, x: number, y: number, s: Shades) => {
  if (t < -0.15) return dither(x, y, (-0.15 - t) * 5) ? s.light : s.mid;
  return dither(x, y, (t - 0.1) * 2.6) ? s.dark : s.mid;
};

/** Heights and radii, from the ground up. Radii are interpolated between rows. */
export type Profile = [height: number, radius: number][];

export function radiusAt(profile: Profile, h: number) {
  for (let i = 1; i < profile.length; i++) {
    const [h0, r0] = profile[i - 1]!;
    const [h1, r1] = profile[i]!;
    if (h <= h1) return h1 === h0 ? r1 : r0 + ((r1 - r0) * (h - h0)) / (h1 - h0);
  }
  return -1;
}

/** A turned piece: every row is a slice of a round body, shaded and outlined. */
export function turned(p: Picture, cx: number, base: number, profile: Profile, s: Shades) {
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

/** Repeats exactly, so that the picture only changes when the drawing does. */
export function random(seed: number) {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}
