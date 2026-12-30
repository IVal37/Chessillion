import { TIERS, type AcceptedAnswer, type MoveQuestion, type Question } from "@/types/content";
import { satisfies } from "@/lib/chess/conditions";
import { looksLikeMove, readMoves, respellMove, toUci } from "@/lib/chess/moves";
import type { Move } from "chess.js";
import { matchTextAnswer } from "@/lib/validation/match";

export type Verdict =
  /** `meant` is the answer as it should be spelled, or null if it was written correctly. */
  | { outcome: "correct"; answer: AcceptedAnswer; submitted: string; meant: string | null }
  | { outcome: "incorrect"; submitted: string }
  /** Not written as a chess move at all. The attempt is not consumed. */
  | { outcome: "unreadable" };

/** The single entry point for judging an answer, shared by every mode of play. */
export function evaluateAnswer(question: Question, raw: string): Verdict {
  if (question.kind === "move") return evaluateMove(question, raw);

  const submitted = raw.trim();
  const result = matchTextAnswer(question, submitted);
  return result.status === "match"
    ? {
        outcome: "correct",
        answer: result.answer,
        submitted,
        meant: result.via === "typo" ? result.meant : null,
      }
    : { outcome: "incorrect", submitted };
}

function evaluateMove(question: MoveQuestion, raw: string): Verdict {
  if (!looksLikeMove(raw)) return { outcome: "unreadable" };
  const submitted = raw.trim();
  // "Ne7" may fit two knights, and "bxc3" a pawn and a bishop. Whichever counts is taken, the most
  // common one first.
  const best = readMoves(question.fen, raw)
    .map(
      (moves) =>
        moves
          .flatMap((move) => acceptedMove(question, move) ?? [])
          .sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier))[0],
    )
    .find((answer) => answer !== undefined);
  return best
    ? { outcome: "correct", answer: best, submitted, meant: respellMove(submitted) }
    : { outcome: "incorrect", submitted };
}

function acceptedMove(question: MoveQuestion, move: Move): AcceptedAnswer | undefined {
  const uci = toUci(move);
  const { validation } = question;
  if (validation.mode === "CONDITION" && !satisfies(move, validation.condition)) return;
  return question.answers.find((a) => a.key === uci);
}
