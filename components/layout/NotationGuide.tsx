const PIECES = [
  ["K", "King"],
  ["Q", "Queen"],
  ["R", "Rook"],
  ["B", "Bishop"],
  ["N", "Knight"],
] as const;

const EXAMPLES = [
  ["e4", "Pawn to e4"],
  ["Nf3", "Knight to f3"],
  ["Bxc6", "Bishop takes on c6"],
  ["exd5", "Pawn on the e-file takes on d5"],
  ["O-O", "Castle kingside"],
  ["O-O-O", "Castle queenside"],
  ["b8=Q", "Pawn becomes a queen"],
  ["Qh5+", "Queen to h5, check"],
  ["Qg7#", "Queen to g7, checkmate"],
  ["1. e4 e5", "Move 1: White plays e4, Black plays e5"],
] as const;

const CELL = 12;
const LEFT = 10;

/** Labels and one example only. Shading the squares would give away the board questions. */
function Coordinates() {
  return (
    <svg
      viewBox="0 0 108 110"
      className="w-36 shrink-0"
      role="img"
      aria-label="A chess board with files a to h along the bottom, ranks 1 to 8 up the side, and the square e4 marked"
    >
      <rect
        x={LEFT + 4 * CELL}
        y={1 + 4 * CELL}
        width={CELL}
        height={CELL}
        fill="var(--color-gold)"
      />
      <path
        d={Array.from(
          { length: 9 },
          (_, i) => `M${LEFT + i * CELL} 1v96M${LEFT} ${1 + i * CELL}h96`,
        ).join("")}
        stroke="currentColor"
        strokeWidth={0.6}
        opacity={0.55}
      />
      <g fill="currentColor" fontSize={7.5} textAnchor="middle">
        {Array.from("abcdefgh", (file, i) => (
          <text key={file} x={LEFT + (i + 0.5) * CELL} y={106}>
            {file}
          </text>
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <text key={i} x={4} y={97 - (i + 0.5) * CELL + 2.7}>
            {i + 1}
          </text>
        ))}
      </g>
    </svg>
  );
}

export function NotationGuide() {
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
        <Coordinates />
        <div className="min-w-40 flex-1">
          <p>
            Every square has a letter and a number, counted from White’s left corner. This one is{" "}
            <strong className="font-semibold">e4</strong>.
          </p>
          <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
            {PIECES.map(([letter, name]) => (
              <div key={letter} className="flex gap-1.5">
                <dt className="font-semibold">{letter}</dt>
                <dd className="text-ink-soft">{name}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-1 text-ink-soft">Pawns have no letter.</p>
        </div>
      </div>
      <dl className="mt-5 divide-y divide-stone border-y border-stone">
        {EXAMPLES.map(([move, meaning]) => (
          <div key={move} className="flex gap-4 py-1.5">
            <dt className="w-20 shrink-0 font-semibold">{move}</dt>
            <dd className="text-ink-soft">{meaning}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-ink-soft">Plain words work too: “knight to f3”.</p>
    </>
  );
}
