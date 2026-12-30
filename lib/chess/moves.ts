import { Chess, type Move } from "chess.js";
import { editDistance } from "@/lib/validation/normalize";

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

/** Every other word that may appear in a move, which must not be mistaken for a misspelled piece. */
const OTHER_WORDS = new Set(
  "move moves goes take takes capture captures from into promote promotes promoting become becomes with check checkmate mate side kingside queenside castles castling castled long short passant".split(
    " ",
  ),
);
/** The names to correct towards, with "knight" also as it sounds. */
const NAMES = [
  ...Object.keys(PIECES).map((name) => [name, name] as const),
  ["night", "knight"],
] as const;

/** "nigth to f3" and "bishp c4" → the piece that was meant. */
function fixPieceNames(text: string): string {
  return text.replace(/[a-z]{4,}/g, (word) => {
    if (PIECES[word] || PIECES[word.replace(/s$/, "")] || OTHER_WORDS.has(word)) return word;
    const meant = NAMES.find(([name]) => {
      const limit = name.length >= 6 ? 2 : 1;
      return name[0] === word[0] && editDistance(word, name, limit) <= limit;
    });
    return meant ? meant[1] : word;
  });
}

/** The move with its piece names spelled right, or null if they already were. */
export function respellMove(notation: string): string | null {
  const lower = notation.toLowerCase();
  const fixed = fixPieceNames(lower);
  return fixed === lower ? null : fixed;
}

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
  const lower = fixPieceNames(text.toLowerCase());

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
  // A b can be a file or a bishop. The case only says which to try first: "bxc8" is a pawn move and
  // "Bxc8" a bishop move, but either counts if the other makes no sense.
  const asPawn = /^([a-h])([1-8])?([a-h][1-8])(?:=?([qrbnk])~?)?$/.exec(compact);
  if (asPawn && !asPawn[2]) {
    const [, file, , to, promotion] = asPawn;
    const pawn = { piece: "p", file, to, promotion };
    if (/^B/.test(text)) readings.push(pawn);
    else readings.unshift(pawn);
  }
  // "b2b3" names two squares, whatever stands on the first.
  const squares = /^([a-h])([1-8])([a-h][1-8])([qrbn])?$/.exec(compact);
  if (squares) {
    const [, file, rank, to, promotion] = squares;
    return [{ file, rank, to, promotion }];
  }
  return readings;
}

/** Whether the text is recognisable as a chess move at all, legal or not. */
export function looksLikeMove(notation: string): boolean {
  return read(notation).length > 0;
}

/**
 * The legal moves the text could mean, for each way of reading it that fits, the likeliest first.
 * Usually one of one, but "Nd2" can fit two knights, and "bxc3" a pawn and a bishop. A promotion
 * without a piece means a queen.
 */
export function readMoves(fen: string, notation: string): Move[][] {
  const legal = legalMoves(fen);
  return read(notation)
    .map((reading) =>
      legal.filter((m) =>
        reading.castle
          ? reading.castle === "k"
            ? m.isKingsideCastle()
            : m.isQueensideCastle()
          : m.to === reading.to &&
            (!reading.piece || m.piece === reading.piece) &&
            (!reading.file || m.from[0] === reading.file) &&
            (!reading.rank || m.from[1] === reading.rank) &&
            m.promotion === (reading.promotion ?? (m.promotion && "q")),
      ),
    )
    .filter((moves) => moves.length > 0);
}
