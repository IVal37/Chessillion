import { memo } from "react";
import { PIECE_PIXELS, PixelPiece } from "@/components/progression/PieceArt";
import { describePlacement, piecesOf } from "@/lib/chess/placement";

/** In art pixels. The whole picture is 160 wide, so 160px, 320px and 480px keep its pixels even. */
const CELL = 18;
const BOARD = 8 * CELL;
const FRAME = 3;
const GUTTER = 10;
const SIZE = BOARD + 2 * FRAME + GUTTER;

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
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className={className}
      role="img"
      aria-label={describePlacement(placement)}
      data-testid="position"
    >
      <g transform={`translate(${GUTTER + FRAME} ${FRAME})`} shapeRendering="crispEdges">
        <rect x={-3} y={-3} width={BOARD + 6} height={BOARD + 6} fill="#0d1711" />
        <rect x={-2} y={-2} width={BOARD + 4} height={BOARD + 4} fill="#a8741f" />
        <rect x={-1} y={-1} width={BOARD + 2} height={BOARD + 2} fill="#0d1711" />
        <rect width={BOARD} height={BOARD} fill="#f1ebdc" />
        <path
          d={Array.from({ length: 64 }, (_, i) => [i % 8, Math.floor(i / 8)] as const)
            .filter(([x, y]) => (x + y) % 2 === 1)
            .map(([x, y]) => `M${x * CELL} ${y * CELL}h${CELL}v${CELL}h${-CELL}Z`)
            .join("")}
          fill="#6f9466"
        />
        {piecesOf(placement).map(({ letter, white, square, column, row }) => (
          <g
            key={square}
            transform={`translate(${column * CELL + 1} ${(row + 1) * CELL - PIECE_PIXELS - 1})`}
          >
            <PixelPiece letter={letter} tone={white ? "white" : "black"} />
          </g>
        ))}
      </g>
      <g fill="currentColor" fontSize={10} textAnchor="middle" className="font-display">
        {Array.from("abcdefgh", (file, i) => (
          <text key={file} x={GUTTER + FRAME + (i + 0.5) * CELL} y={SIZE - 1.5}>
            {file}
          </text>
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <text key={i} x={4} y={FRAME + (i + 0.5) * CELL + 3}>
            {8 - i}
          </text>
        ))}
      </g>
    </svg>
  );
});
