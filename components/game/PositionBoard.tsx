import { memo } from "react";
import { describePlacement, piecesOf, type PieceLetter } from "@/lib/chess/placement";

const CELL = 45;
const GUTTER = 24;
const SIZE = 8 * CELL;

const BASE = "M11.5 39.5V36C11.5 34 13 33 15 33H30C32 33 33.5 34 33.5 36V39.5Z";
/** Original flat silhouettes, one square each. Later paths are drawn on top of earlier ones. */
const SHAPES: Record<PieceLetter, string[]> = {
  p: [
    "M19 21H26C26 27 28 30 30 33H15C17 30 19 27 19 21Z",
    "M22.5 9A6 6 0 0 1 26.5 19.5H28.5V22.5H16.5V19.5H18.5A6 6 0 0 1 22.5 9Z",
    BASE,
  ],
  r: ["M16.5 18H28.5L30 33H15Z", "M12.5 8H17V11.5H20.3V8H24.7V11.5H28V8H32.5V18.5H12.5Z", BASE],
  b: [
    "M19 26H26L29 33H16Z",
    "M22.5 9.5C29 14 31 19 28.5 24.5L27 27H18L16.5 24.5C14 19 16 14 22.5 9.5Z",
    "M22.5 5A2.6 2.6 0 0 1 22.5 10.2A2.6 2.6 0 0 1 22.5 5Z",
    BASE,
  ],
  n: [
    "M15 33C15 27 21 24.5 20.5 19.5C18.5 21.5 16 21.5 14.5 23.5C13 25.5 9.5 24.5 9.5 21.5C11 18.5 13 15.5 14 12.5L14.5 7L19 10.5C27 10 32 16.5 32 25C32 28 31 30.5 30.5 33Z",
    BASE,
  ],
  q: [
    "M15 33L9.5 14.5L16.5 22L18 11L22.5 21L27 11L28.5 22L35.5 14.5L30 33Z",
    "M9.5 11A2.3 2.3 0 0 1 9.5 15.6A2.3 2.3 0 0 1 9.5 11Z",
    "M18 7A2.3 2.3 0 0 1 18 11.6A2.3 2.3 0 0 1 18 7Z",
    "M27 7A2.3 2.3 0 0 1 27 11.6A2.3 2.3 0 0 1 27 7Z",
    "M35.5 11A2.3 2.3 0 0 1 35.5 15.6A2.3 2.3 0 0 1 35.5 11Z",
    BASE,
  ],
  k: [
    "M20.9 4H24.1V7H27V10.2H24.1V15H20.9V10.2H18V7H20.9Z",
    "M15 33C9 28 7.5 23 10.5 19.5C14 15.5 20 17 22.5 21.5C25 17 31 15.5 34.5 19.5C37.5 23 36 28 30 33Z",
    BASE,
  ],
};
/** Small cuts that tell the pieces apart: the bishop's slit and the knight's eye. */
const DETAILS: Partial<Record<PieceLetter, string>> = {
  b: "M22.5 14.5V22M19 18.2H26",
  n: "M17.3 15.2V15.3",
};

/** A still picture of a position. It is never clickable: the answer is typed. */
export const PositionBoard = memo(function PositionBoard({
  placement,
  className,
}: {
  placement: string;
  className?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${SIZE + GUTTER} ${SIZE + GUTTER}`}
      className={className}
      role="img"
      aria-label={describePlacement(placement)}
      data-testid="position"
    >
      <g transform={`translate(${GUTTER} 0)`}>
        <rect width={SIZE} height={SIZE} fill="#ece4cf" />
        <path
          d={Array.from({ length: 64 }, (_, i) => [i % 8, Math.floor(i / 8)] as const)
            .filter(([x, y]) => (x + y) % 2 === 1)
            .map(([x, y]) => `M${x * CELL} ${y * CELL}h${CELL}v${CELL}h${-CELL}Z`)
            .join("")}
          fill="#748b6a"
        />
        {piecesOf(placement).map(({ letter, white, square, column, row }) => {
          const [fill, line] = white ? ["#fffdf6", "#202820"] : ["#202820", "#f5f0e4"];
          return (
            <g
              key={square}
              transform={`translate(${(column + 0.5) * CELL} ${(row + 0.5) * CELL}) scale(1.16) translate(-22.5 -22)`}
              fill={fill}
              stroke={line}
              strokeWidth={white ? 1.6 : 1.1}
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              {SHAPES[letter].map((d) => (
                <path key={d} d={d} />
              ))}
              {DETAILS[letter] && (
                <path d={DETAILS[letter]} fill="none" strokeWidth={letter === "n" ? 3 : 1.6} />
              )}
            </g>
          );
        })}
      </g>
      <g fill="currentColor" fontSize={19} fontWeight={600} textAnchor="middle">
        {Array.from("abcdefgh", (file, i) => (
          <text key={file} x={GUTTER + (i + 0.5) * CELL} y={SIZE + 19}>
            {file}
          </text>
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <text key={i} x={9} y={(i + 0.5) * CELL + 6.5}>
            {8 - i}
          </text>
        ))}
      </g>
    </svg>
  );
});
