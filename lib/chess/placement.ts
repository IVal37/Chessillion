/** Reads the first field of a FEN: which piece stands where. Safe to use in the browser. */
export const PIECE_NAMES = {
  k: "king",
  q: "queen",
  r: "rook",
  b: "bishop",
  n: "knight",
  p: "pawn",
} as const;
export type PieceLetter = keyof typeof PIECE_NAMES;

export type PlacedPiece = {
  letter: PieceLetter;
  white: boolean;
  square: string;
  /** Counted from the top left, as White sees the board. */
  column: number;
  row: number;
};

export function piecesOf(placement: string): PlacedPiece[] {
  return placement.split("/").flatMap((line, row) => {
    const found: PlacedPiece[] = [];
    let column = 0;
    for (const c of line) {
      if (/\d/.test(c)) column += Number(c);
      else {
        const letter = c.toLowerCase() as PieceLetter;
        const square = `${"abcdefgh"[column]}${8 - row}`;
        found.push({ letter, white: c !== letter, square, column: column++, row });
      }
    }
    return found;
  });
}

/** The same board in words: "White has a king on g1 and a queen on d1. Black has a king on g8." */
export function describePlacement(placement: string): string {
  const pieces = piecesOf(placement).sort(
    (a, b) => "kqrbnp".indexOf(a.letter) - "kqrbnp".indexOf(b.letter),
  );
  return [true, false]
    .flatMap((white) => {
      const names = pieces
        .filter((p) => p.white === white)
        .map((p) => `a ${PIECE_NAMES[p.letter]} on ${p.square}`);
      if (names.length === 0) return [];
      const list =
        names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
      return `${white ? "White" : "Black"} has ${list}.`;
    })
    .join(" ");
}
