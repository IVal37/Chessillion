import { TIERS, type AcceptedAnswer, type TextQuestion } from "@/types/content";
import { editDistance, normalizeAnswer } from "./normalize";

export type MatchResult =
  { status: "match"; answer: AcceptedAnswer; via: "exact" | "typo" } | { status: "none" };

/** Typos allowed for a word or phrase of this length. Short answers must be spelled exactly. */
export function allowedTypos(length: number): number {
  if (length >= 10) return 2;
  if (length >= 5) return 1;
  return 0;
}

/**
 * Deterministic text matching. Exact matches on canonical names and aliases always win. Otherwise a
 * small, length-dependent number of typos is forgiven, provided the first letter is right, any
 * digits are identical. When two answers are equally close, the better-known one is meant.
 */
export function matchTextAnswer(
  question: Pick<TextQuestion, "answers" | "rejects" | "exact">,
  raw: string,
): MatchResult {
  const input = normalizeAnswer(raw);
  if (!input) return { status: "none" };

  const forms = question.answers.map((answer) => ({
    answer,
    names: [...new Set([answer.canonical, ...answer.aliases].map(normalizeAnswer))],
  }));

  const exact = forms.filter(({ names }) => names.includes(input));
  if (exact.length) return { status: "match", answer: bestKnown(exact), via: "exact" };

  const rejects = question.rejects.map(normalizeAnswer);
  if (rejects.includes(input)) return { status: "none" };

  const max = question.exact ? 0 : allowedTypos(input.length);
  if (max === 0) return { status: "none" };

  const digits = input.replace(/\D/g, "");
  const distanceTo = (names: string[]) =>
    Math.min(
      ...names.map((name) =>
        name[0] === input[0] && name.replace(/\D/g, "") === digits
          ? editDistance(input, name, Math.min(max, allowedTypos(name.length)))
          : Infinity,
      ),
    );
  // editDistance reports `limit + 1` when a name is out of range, so re-check against each limit.
  const within = (names: string[]) => {
    const usable = names.filter((n) => {
      const limit = Math.min(max, allowedTypos(n.length));
      return limit > 0 && distanceTo([n]) <= limit;
    });
    return usable.length ? distanceTo(usable) : Infinity;
  };

  const scored = forms
    .map(({ answer, names }) => ({ answer, distance: within(names) }))
    .filter((c) => c.distance < Infinity);
  if (scored.length === 0) return { status: "none" };

  const best = Math.min(...scored.map((c) => c.distance));
  // A known wrong answer that is at least as close as any accepted one is not a typo.
  if (within(rejects) <= best) return { status: "none" };

  return {
    status: "match",
    answer: bestKnown(scored.filter((c) => c.distance === best)),
    via: "typo",
  };
}

/** The most common answer, which is also worth the least. Listed order settles a draw. */
const bestKnown = (candidates: { answer: AcceptedAnswer }[]): AcceptedAnswer =>
  candidates
    .map((c) => c.answer)
    .reduce((a, b) => (TIERS.indexOf(b.tier) < TIERS.indexOf(a.tier) ? b : a));
