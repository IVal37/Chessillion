import { Chess, type Move } from "chess.js";

export function toUci(move: Pick<Move, "from" | "to" | "promotion">): string {
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}

export function legalMoves(fen: string): Move[] {
  return new Chess(fen).moves({ verbose: true });
}

const PIECES: Record<string, string> = {
  king: "k",
  queen: "q",
  rook: "r",
  castle: "r",
  bishop: "b",
  knight: "n",
  horse: "n",
  pawn: "p",
};

type Reading = {
  castle?: "k" | "q";
  piece?: string;
  file?: string;
  rank?: string;
  to?: string;
  promotion?: string;
};

/** Reads a move the way a person would write it: "Nf3", "nf3", "knight to f3", "castle", "g1f3". */
function read(notation: string): Reading[] {
  const text = notation
    .trim()
    .replace(/^\d+\s*\.+\s*/, "")
    .replace(/[+#!?.,…]/g, " ")
    .replace(/\be\s*p\b|\ben passant\b/i, " ")
    .replace(/\s+/g, " ")
    .trim();
  const lower = text.toLowerCase();

  if (
    /^[o0][\s-]?[o0][\s-]?[o0]$|^(castles? )?(long|queen ?side)( castl\w+)?$|^castles? (long|queen ?side)$/.test(
      lower,
    )
  )
    return [{ castle: "q" }];
  if (/^[o0][\s-]?[o0]$|^castl(e|es|ing)$|^(castles? )?(short|king ?side)( castl\w+)?$/.test(lower))
    return [{ castle: "k" }];

  const compact = lower
    .replace(/\b(king|queen|rook|castle|bishop|knight|horse|pawn)s?\b/g, (w) =>
      w === "pawn" ? "p" : `${PIECES[w]!}~`,
    )
    .replace(
      /\b(moves?|goes|to|takes?|captures?|on|at|the|from|into|promotes?|promoting|becomes?|and|a|with|check(mate)?|mate)\b/g,
      " ",
    )
    .replace(/[\s\-x:×()]/g, "");
  const match =
    /^([kqrbnp])?(~)?([a-h])?([1-8])?([a-h][1-8])(?:=?([qrbnk])~?)?$/.exec(compact) ??
    /^(p)?(~)?([a-h])?([1-8])?([a-h][1-8])(?:=?([qrbnk])~?)?$/.exec(compact);
  const readings: Reading[] = [];
  if (match) {
    const [, piece, , file, rank, to, promotion] = match;
    readings.push({ piece: piece ?? (file && rank ? undefined : "p"), file, rank, to, promotion });
  }
  // A lower-case b is a file before it is a bishop: "bxc8" and "b4" are pawn moves.
  const asPawn = /^([a-h])([1-8])?([a-h][1-8])(?:=?([qrbnk])~?)?$/.exec(compact);
  if (asPawn && !asPawn[2] && !/^B/.test(text)) {
    const [, file, , to, promotion] = asPawn;
    readings.unshift({ piece: "p", file, to, promotion });
  }
  // "b2b3" names two squares, whatever stands on the first.
  const squares = /^([a-h])([1-8])([a-h][1-8])([qrbn])?$/.exec(compact);
  if (squares) {
    const [, file, rank, to, promotion] = squares;
    readings.unshift({ file, rank, to, promotion });
  }
  return readings;
}

/** Whether the text is recognisable as a chess move at all, legal or not. */
export function looksLikeMove(notation: string): boolean {
  return read(notation).length > 0;
}

/**
 * Every legal move the text could mean, using the first reading that fits. Usually one, but "Nd2"
 * can fit two knights. A promotion without a piece means a queen.
 */
export function readMoves(fen: string, notation: string): Move[] {
  const legal = legalMoves(fen);
  for (const reading of read(notation)) {
    const found = legal.filter((m) =>
      reading.castle
        ? reading.castle === "k"
          ? m.isKingsideCastle()
          : m.isQueensideCastle()
        : m.to === reading.to &&
          (!reading.piece || m.piece === reading.piece) &&
          (!reading.file || m.from[0] === reading.file) &&
          (!reading.rank || m.from[1] === reading.rank) &&
          m.promotion === (reading.promotion ?? (m.promotion && "q")),
    );
    if (found.length) return found;
  }
  return [];
}
