import { bankSchema, rotationSchema, type Question, type Rotation } from "@/types/content";
import { legalMoves, toUci } from "@/lib/chess/moves";
import { satisfies } from "@/lib/chess/conditions";
import { bestScore, isQualityMove } from "@/lib/chess/quality";
import {
  CURRENT_SCORING_VERSION,
  MIN_REFERENCE_GAMES,
  QUESTIONS_PER_CHALLENGE,
} from "@/lib/scoring/config";
import { scoringConfig, tierForFrequency } from "@/lib/scoring/score";
import { normalizeAnswer } from "@/lib/validation/normalize";

/** Every reason a question is unfit to publish. An empty list means it is ready. */
export function questionProblems(question: Question): string[] {
  const problems: string[] = [];
  const keys = new Set<string>();
  for (const answer of question.answers) {
    if (keys.has(answer.key)) problems.push(`duplicate answer ${answer.key}`);
    keys.add(answer.key);
    if (answer.source === "curated" && answer.frequency !== null) {
      problems.push(`${answer.canonical}: curated rarity must not carry a percentage`);
    }
    if (answer.source === "database") {
      if (answer.frequency === null || answer.count === null) {
        problems.push(`${answer.canonical}: database rarity needs a count and a frequency`);
      } else if (
        answer.tier !== tierForFrequency(answer.frequency, scoringConfig(CURRENT_SCORING_VERSION))
      ) {
        problems.push(`${answer.canonical}: tier does not match its frequency`);
      }
    }
  }

  const usesDatabase = question.answers.some((a) => a.source === "database");
  if (usesDatabase) {
    if (!question.dataset) problems.push("database rarity without a dataset");
    else if (!question.dataset.complete)
      problems.push("dataset is truncated, so missing moves are unknown, not rare");
    const games = question.answers.reduce((sum, a) => sum + (a.count ?? 0), 0);
    if (games < MIN_REFERENCE_GAMES) problems.push(`only ${games} reference games`);
  } else if (question.dataset) {
    problems.push("a dataset is cited but not used");
  }

  // The main design rule: a beginner must always have something easy to say.
  if (!question.answers.some((a) => a.tier === "pawn" || a.tier === "knight"))
    problems.push("no easy answer: nothing is worth a pawn or a knight");

  if (question.kind === "text") {
    const owner = new Map<string, string>();
    for (const answer of question.answers) {
      if (answer.key !== normalizeAnswer(answer.canonical))
        problems.push(`${answer.canonical}: stale key`);
      for (const name of new Set([answer.canonical, ...answer.aliases].map(normalizeAnswer))) {
        if (!name) problems.push(`${answer.canonical}: empty alias`);
        const other = owner.get(name);
        if (other) problems.push(`"${name}" could mean ${other} or ${answer.canonical}`);
        owner.set(name, answer.canonical);
      }
    }
    for (const name of question.rejects) {
      if (owner.has(normalizeAnswer(name)))
        problems.push(`"${name}" is both accepted and rejected`);
    }
    return problems;
  }

  if (question.board && question.board !== question.fen.split(" ")[0])
    problems.push("the picture shows a different position");

  const { validation } = question;
  const evaluations = validation.mode === "QUALITY_FILTERED_MOVE" ? validation.evaluations : null;
  const best = evaluations && bestScore(Object.values(evaluations));
  const expected = legalMoves(question.fen).filter((move) => {
    if (validation.mode === "LISTED_MOVES") return keys.has(toUci(move));
    if (validation.mode === "CONDITION") return satisfies(move, validation.condition);
    if (validation.mode === "QUALITY_FILTERED_MOVE") {
      const score = evaluations?.[toUci(move)];
      if (!score) problems.push(`${move.san} has no engine evaluation`);
      return score && best ? isQualityMove(best, score, validation.maxLossCp) : false;
    }
    return true;
  });
  const expectedKeys = new Set(expected.map(toUci));
  for (const move of expected)
    if (!keys.has(toUci(move))) problems.push(`${move.san} qualifies but has no rarity`);
  for (const a of question.answers)
    if (!expectedKeys.has(a.key)) problems.push(`${a.canonical} does not qualify`);
  return problems;
}

export function validateContent(
  bankJson: unknown,
  rotationJson: unknown,
): { questions: Question[]; rotation: Rotation } {
  const { questions } = bankSchema.parse(bankJson);
  const rotation = rotationSchema.parse(rotationJson);
  const problems = questions.flatMap((q) => questionProblems(q).map((p) => `${q.id}: ${p}`));
  const byId = new Map(questions.map((q) => [q.id, q]));
  if (byId.size !== questions.length) problems.push("question ids are not unique");
  const used = new Set<string>();
  for (const { slot, questionIds } of rotation) {
    if (questionIds.length !== QUESTIONS_PER_CHALLENGE) problems.push(`slot ${slot}: wrong length`);
    for (const id of questionIds) {
      if (!byId.has(id)) problems.push(`slot ${slot}: unknown question ${id}`);
      if (used.has(id)) problems.push(`slot ${slot}: ${id} is already used by another day`);
      used.add(id);
    }
  }
  if (problems.length) throw new Error(`Content is not publishable:\n  ${problems.join("\n  ")}`);
  return { questions, rotation };
}
