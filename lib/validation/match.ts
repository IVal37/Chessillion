import { TIERS, type AcceptedAnswer, type TextQuestion } from "@/types/content";
import { editDistance, normalizeAnswer, soundOf } from "./normalize";

export type MatchResult =
  | { status: "match"; answer: AcceptedAnswer; via: "exact" }
  /** `meant` is what the player wrote, spelled right. */
  | { status: "match"; answer: AcceptedAnswer; via: "typo"; meant: string }
  | { status: "none" };

/** Typos allowed for a word or phrase of this length. Short answers must be spelled exactly. */
export function allowedTypos(length: number): number {
  if (length >= 10) return 2;
  if (length >= 5) return 1;
  return 0;
}
/** Mistakes allowed between two sounds. Zero still forgives a name spelled just as it sounds. */
const allowedInSound = (length: number) => (length >= 10 ? 2 : length >= 7 ? 1 : 0);
const SHORTEST_SOUND = 3;

const digitsOf = (text: string) => text.replace(/\D/g, "");

/** How far apart two spellings of one word are, or Infinity if they are too different. */
function slips(input: string, name: string, typos = allowedTypos): number {
  if (input === name) return 0;
  if (input[0] === name[0]) {
    const limit = Math.min(typos(input.length), typos(name.length));
    const count = limit > 0 ? editDistance(input, name, limit) : Infinity;
    if (count <= limit) return count;
  }
  const [heard, sound] = [soundOf(input), soundOf(name)];
  const shorter = Math.min(heard.length, sound.length);
  if (heard[0] !== sound[0] || shorter < SHORTEST_SOUND) return Infinity;
  const limit = allowedInSound(shorter);
  const count = editDistance(heard, sound, limit);
  // Sounding right is as good as one typo, so "Carlson" is Carlsen and not some Karlsson.
  return count <= limit ? count + 1 : Infinity;
}

/** In a longer name, even a four-letter word may have a slip. */
const typosInPhrase = (length: number) => (length === 4 ? 1 : allowedTypos(length));

function misspelling(input: string, name: string): number {
  if (digitsOf(input) !== digitsOf(name)) return Infinity;
  const [typed, words] = [input.split(" "), name.split(" ")];
  if (typed.length === 1 || typed.length !== words.length) return slips(input, name);
  // Word by word, or a shared first name would make up for the wrong surname.
  return typed.reduce((sum, word, i) => sum + slips(word, words[i]!, typosInPhrase), 0);
}

/**
 * Deterministic text matching. Exact matches on canonical names and aliases always win. Otherwise
 * it helps a little with spelling: a few typos, more in longer names, and names written the way
 * they sound. The first sound and any digits must be right, so an unfinished or guessed name gives
 * nothing away. When two answers are equally close, the
 * better-known one is meant.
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
  if (question.exact || rejects.includes(input)) return { status: "none" };

  const closest = (names: string[]) =>
    names.reduce(
      (best, name) => {
        const distance = misspelling(input, name);
        return distance < best.distance ? { name, distance } : best;
      },
      { name: "", distance: Infinity },
    );

  const scored = forms
    .map(({ answer, names }) => ({ answer, ...closest(names) }))
    .filter((c) => c.distance < Infinity);
  if (scored.length === 0) return { status: "none" };

  const best = Math.min(...scored.map((c) => c.distance));
  // A known wrong answer that is at least as close as any accepted one is not a typo.
  if (closest(rejects).distance <= best) return { status: "none" };

  const answer = bestKnown(scored.filter((c) => c.distance === best));
  const { name } = scored.find((c) => c.answer === answer)!;
  return { status: "match", answer, via: "typo", meant: written(name, answer.canonical) };
}

/** A normalized name as it is properly written, with the capitals and accents of the full answer. */
function written(name: string, canonical: string): string {
  if (name === normalizeAnswer(canonical)) return canonical;
  const proper = new Map(
    (canonical.match(/[\p{L}\p{N}'’]+/gu) ?? []).map((word) => [normalizeAnswer(word), word]),
  );
  const text = name
    .split(" ")
    .map((word) => proper.get(word) ?? word[0]!.toUpperCase() + word.slice(1))
    .join(" ");
  // Whatever is put in the box has to be accepted when it is sent again.
  return normalizeAnswer(text) === name ? text : name;
}

/** The most common answer, which is also worth the least. Listed order settles a draw. */
const bestKnown = (candidates: { answer: AcceptedAnswer }[]): AcceptedAnswer =>
  candidates
    .map((c) => c.answer)
    .reduce((a, b) => (TIERS.indexOf(b.tier) < TIERS.indexOf(a.tier) ? b : a));
