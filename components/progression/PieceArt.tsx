import type { PieceLetter } from "@/lib/chess/placement";
import type { Tier } from "@/types/content";

/** Small flat pixel pieces, for lists and for pictured positions. One character is one pixel. */
const ROWS: Record<PieceLetter, string> = {
  k: "......#......|.....###.....|......#......|..###.#.###..|.###########.|.###########.|.###########.|..#########..|...#######...|....#####....|...#######...|..#########..|..#########..",
  q: ".....#.....|#...###...#|##..###..##|##.#####.##|.#########.|.#########.|..#######..|...#####...|...#####...|..#######..|.#########.|.#########.",
  r: "##.###.##|##.###.##|#########|#########|.#######.|..#####..|..#####..|..#####..|.#######.|#########|#########",
  b: "....#....|....#....|...###...|..###.##.|.###.###.|.##.####.|.#######.|.#######.|..#####..|...###...|..#####..|.#######.|#########|#########",
  n: "....#.#...|...#####..|..#######.|.##.######|##########|####.#####|.#..######|...######.|..#######.|..########|.#########|.#########",
  p: "...###...|..#####..|..#####..|..#####..|...###...|..#####..|...###...|...###...|..#####..|.#######.|.#######.",
};

/** Every piece fits this square, outline included, and stands on its lower edge. */
export const PIECE_PIXELS = 16;

const TONES = {
  gold: { line: "#2a1c0c", dark: "#a8741f", mid: "#eab03f", light: "#ffe9a8" },
  ivory: { line: "#4b4a34", dark: "#958c6d", mid: "#c4bb99", light: "#ece5cc" },
  white: { line: "#1a2a20", dark: "#d8cfae", mid: "#f5ecd0", light: "#fffdf6" },
  black: { line: "#f5f0e4", dark: "#0d1711", mid: "#1d2f25", light: "#35543f" },
};
type Tone = keyof typeof TONES;

/** One path for each shade, lit from the left. */
const PATHS = Object.fromEntries(
  Object.entries(ROWS).map(([letter, art]) => {
    const rows = art.split("|");
    const width = rows[0]!.length;
    const on = (x: number, y: number) => rows[y]?.[x] === "#";
    const paths = { line: "", dark: "", mid: "", light: "" };
    const left = Math.floor((PIECE_PIXELS - width) / 2);
    const top = PIECE_PIXELS - 1 - rows.length;
    for (let y = -1; y <= rows.length; y++)
      for (let x = -1; x <= width; x++) {
        const t = (x + 0.5) / width;
        const shade = on(x, y)
          ? t < 0.42
            ? "light"
            : t < 0.68
              ? "mid"
              : "dark"
          : [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => on(x + a, y + b)))
            ? "line"
            : null;
        if (shade) paths[shade] += `M${left + x} ${top + y}h1v1h-1Z`;
      }
    return [letter, paths];
  }),
) as Record<PieceLetter, Record<keyof (typeof TONES)["gold"], string>>;

/** For use inside an existing SVG. The origin is the square's upper left corner. */
export function PixelPiece({ letter, tone }: { letter: PieceLetter; tone: Tone }) {
  const paths = PATHS[letter];
  const colours = TONES[tone];
  return (
    <>
      {(["line", "dark", "mid", "light"] as const).map((shade) => (
        <path key={shade} d={paths[shade]} fill={colours[shade]} />
      ))}
    </>
  );
}

const LETTER: Record<Tier, PieceLetter> = {
  pawn: "p",
  knight: "n",
  bishop: "b",
  rook: "r",
  queen: "q",
  king: "k",
};

/** A standalone piece. Sizes that are multiples of 16px keep its pixels even. */
export function PieceIcon({
  piece,
  tone = "gold",
  className,
  label,
}: {
  piece: Tier;
  tone?: Tone;
  className?: string;
  label?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${PIECE_PIXELS} ${PIECE_PIXELS}`}
      className={className}
      shapeRendering="crispEdges"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <PixelPiece letter={LETTER[piece]} tone={tone} />
    </svg>
  );
}
