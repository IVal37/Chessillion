import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import type { MoveCondition } from "@/types/content";

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

/** Enemy pieces attacked by the piece standing on `from` after the move has been played. */
function attackedBy(after: Chess, from: Square, mover: "w" | "b"): Square[] {
  const enemy = mover === "w" ? "b" : "w";
  return after
    .board()
    .flat()
    .flatMap((p) => (p && p.color === enemy ? [p.square] : []))
    .filter((square) => after.attackers(square, mover).includes(from));
}

const hasMateInOne = (fen: string) => {
  const chess = new Chess(fen);
  return chess.moves().some((san) => san.endsWith("#"));
};

/** The same position with the other side to move, or null if that would be impossible. */
function passTurn(fen: string): string | null {
  const [board, turn, castling, , half, full] = fen.split(" ");
  const next = turn === "w" ? "b" : "w";
  try {
    const flipped = new Chess([board, next, castling, "-", half, full].join(" "));
    const king = flipped.findPiece({ type: "k", color: turn as "w" | "b" })[0];
    return king && flipped.isAttacked(king, next) ? null : flipped.fen();
  } catch {
    return null;
  }
}

/** Two enemy pieces on one line from a bishop, rook or queen, and one of them is the king. */
function pinsOrSkewers(after: Chess, from: Square, mover: "w" | "b"): boolean {
  if (!"brq".includes(after.get(from)!.type)) return false;
  const enemy = mover === "w" ? "b" : "w";
  if (after.attackers(from, enemy).length > 0) return false;
  return attackedBy(after, from, mover).some((front) => {
    const piece = after.get(front)!;
    if (piece.type === "p") return false;
    const without = new Chess(after.fen());
    const before = new Set(attackedBy(after, from, mover));
    without.remove(front);
    const behind = attackedBy(without, from, mover).filter((square) => !before.has(square));
    return behind.some((square) => {
      const target = after.get(square)!;
      return target.type === "k" || (piece.type === "k" && target.type !== "p");
    });
  });
}

/** Whether a legal move satisfies a question's condition. Evaluated on the resulting position. */
export function satisfies(move: Move, condition: MoveCondition): boolean {
  const after = new Chess(move.after);
  switch (condition.type) {
    case "check":
      return after.isCheck();
    case "checkmate":
      return after.isCheckmate();
    case "capture":
      return move.isCapture() || move.isEnPassant();
    case "promotion":
      return move.promotion !== undefined;
    case "escapesCheck":
      return new Chess(move.before).isCheck();
    case "movesPiece":
      return condition.pieces.includes(move.piece);
    case "attacks": {
      // The moved piece itself must create the attack.
      return attackedBy(after, move.to, move.color).includes(condition.square as Square);
    }
    case "defends":
      return (
        after.get(condition.square as Square)?.color === move.color &&
        after.attackers(condition.square as Square, move.color).includes(move.to)
      );
    case "pinOrSkewer":
      return pinsOrSkewers(after, move.to, move.color);
    case "stopsMate":
      return !hasMateInOne(move.after);
    case "threatensMate": {
      const passed = passTurn(move.after);
      return passed !== null && hasMateInOne(passed);
    }
    case "fork": {
      // The forking piece must be safe, and each target must be the king, more valuable than the
      // forker, or an undefended piece.
      const enemy = move.color === "w" ? "b" : "w";
      const forker = after.get(move.to)!;
      if (after.attackers(move.to, enemy).length > 0) return false;
      const targets = attackedBy(after, move.to, move.color).filter((square) => {
        const target = after.get(square)!;
        return (
          target.type === "k" ||
          VALUE[target.type] > VALUE[forker.type] ||
          (target.type !== "p" && after.attackers(square, enemy).length === 0)
        );
      });
      return targets.length >= condition.minTargets;
    }
  }
}
