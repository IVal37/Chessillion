import { TIERS, type AcceptedAnswer, type MoveQuestion, type Question } from "@/types/content";
import { satisfies } from "@/lib/chess/conditions";
import { looksLikeMove, readMoves, toUci } from "@/lib/chess/moves";
import type { Move } from "chess.js";
import { bestScore, isQualityMove } from "@/lib/chess/quality";
import { matchTextAnswer } from "@/lib/validation/match";

export type Verdict =
  | { outcome: "correct"; answer: AcceptedAnswer; submitted: string }
  | { outcome: "incorrect"; submitted: string }
  /** Not written as a chess move at all. The attempt is not consumed. */
  | { outcome: "unreadable" };

/** The single entry point for judging an answer, shared by every mode of play. */
export function evaluateAnswer(question: Question, raw: string): Verdict {
  if (question.kind === "move") return evaluateMove(question, raw);

  const submitted = raw.trim();
  const result = matchTextAnswer(question, submitted);
  return result.status === "match"
    ? { outcome: "correct", answer: result.answer, submitted }
    : { outcome: "incorrect", submitted };
}

function evaluateMove(question: MoveQuestion, raw: string): Verdict {
  if (!looksLikeMove(raw)) return { outcome: "unreadable" };
  const submitted = raw.trim();
  // "Ne7" may fit two knights. Whichever reading counts is taken, the most common one first.
  const [best] = readMoves(question.fen, raw)
    .flatMap((move) => acceptedMove(question, move) ?? [])
    .sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier));
  return best
    ? { outcome: "correct", answer: best, submitted }
    : { outcome: "incorrect", submitted };
}

function acceptedMove(question: MoveQuestion, move: Move): AcceptedAnswer | undefined {
  const uci = toUci(move);
  const { validation } = question;
  if (validation.mode === "CONDITION" && !satisfies(move, validation.condition)) return;
  if (validation.mode === "QUALITY_FILTERED_MOVE") {
    const played = validation.evaluations[uci];
    const best = bestScore(Object.values(validation.evaluations));
    if (!played || !isQualityMove(best, played, validation.maxLossCp)) return;
  }
  return question.answers.find((a) => a.key === uci);
}
