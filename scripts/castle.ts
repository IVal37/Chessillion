/** The castle's colours and its chequered floor, shared by the title screen and the hall inside. */
import type { Shades } from "./pixels";

export type Palette = {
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
  /** Inside: the walls and the floor are in shade. */
  hall: { stone: Shades; ivory: string; moss: string };
};

export const NIGHT: Palette = {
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
  hall: {
    stone: { line: "#16291e", dark: "#213b2d", mid: "#284634", light: "#325540" },
    ivory: "#8f9b77",
    moss: "#36523f",
  },
};

export const DAY: Palette = {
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
  hall: {
    stone: { line: "#8b8762", dark: "#aaa47c", mid: "#b9b189", light: "#cbc39b" },
    ivory: "#efe6c6",
    moss: "#6f9a68",
  },
};

export const WOOD: Shades = { line: "#2a1c0c", dark: "#5f3f18", mid: "#82592a", light: "#a8743a" };
export const GOLD: Shades = { line: "#2a1c0c", dark: "#a8741f", mid: "#eab03f", light: "#ffe9a8" };

/**
 * The board in one-point perspective: files meet at a point behind the gate, and the middle file
 * is the path. `x` is measured from the middle and `down` from the eye. `line` is how thick the
 * lines on the path are.
 */
export function floorColour(
  x: number,
  down: number,
  c: Pick<Palette, "ivory" | "moss" | "path" | "pathLine">,
  line = 1,
) {
  const rowAt = (d: number) => Math.floor(330 / d + 0.35);
  const width = 1.05 / down;
  const u = x * width + 0.5;
  const file = Math.floor(u);
  const row = rowAt(down);
  if (file !== 0) return (row + file) % 2 === 0 ? c.ivory : c.moss;
  const edge = Math.min(u, 1 - u) < width * line || row !== rowAt(down + line);
  return edge ? c.pathLine : c.path;
}
