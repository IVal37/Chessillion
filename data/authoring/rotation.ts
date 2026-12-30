import type { Rotation } from "../../types/content";
import { MIN_ANSWERS, PLAYED_ONCE } from "../../lib/scoring/config";
import type { AuthoredQuestion } from "./types";

/**
 * The days that have begun, exactly as they were played. They never change, and their questions
 * are not used anywhere else.
 */
const PLAYED = [
  "surname-c queen-blind-spots openings-letter-c champions-before-1980 women-champions club-2700-asia good-kings-knight",
  "countries-many-gms terms-a gambits-d4 women-players chess-twitch-kick gm-france-low-countries check-three-pieces",
  "chess-streamers piece-materials openings-e4 tournaments chess-authors famous-games defend-knight",
  "chess-sites rook-from-a1 openings-people won-us-championship born-since-2000 online-variants mate-queen-two-rooks",
].map((ids) => ids.split(" "));

/** Kept together and dealt last. Day #003 began with these, until its questions were replaced. */
const LAST =
  "played-before-1990 chess-pieces openings-flank number-one gm-caucasus two-knights target-f7-queen-and-rook".split(
    " ",
  );

type Slots = AuthoredQuestion["category"][][];
/** What a day is made of, in playing order. A slot takes any of its categories. */
const USUAL: Slots = [
  ["trivia"],
  ["knowledge", "position"],
  ["openings"],
  ["trivia"],
  ["openings", "trivia", "knowledge"],
  ["move", "position", "knowledge", "trivia"],
  ["move"],
];
/** Every sixth day rests the openings and has chess words and board vision instead. */
const NO_OPENING: Slots = [
  ["trivia"],
  ["knowledge"],
  ["position"],
  ["trivia"],
  ["trivia", "knowledge"],
  ["move", "knowledge", "trivia"],
  ["move"],
];
const slotsFor = (day: number) => (day % 6 === 5 ? NO_OPENING : USUAL);
/** Questions of one family stay at least this many days apart where the numbers allow. */
const IDEAL_GAP = 6;

/** Families that would feel like the same subject twice in a day. */
const subject = (q: AuthoredQuestion) => (q.category === "position" ? q.category : q.family);

/** A small seeded generator, so the same questions always give the same calendar. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deals questions into days: seven a day, one per slot, spreading each family evenly over the
 * calendar. Days run out when a slot can no longer be filled; the rest is kept in reserve.
 */
export function buildRotation(
  questions: AuthoredQuestion[],
  /** How many answers each question ended up with. */
  sizes: Map<string, number>,
): {
  rotation: Rotation;
  unused: string[];
} {
  const next = random(20270101);
  const pool = questions
    .map((q) => ({ q, key: next() }))
    .sort((a, b) => a.key - b.key)
    .map(({ q }) => q);
  const total = new Map<string, number>();
  for (const q of pool) total.set(q.family, (total.get(q.family) ?? 0) + 1);

  const left = new Map(total);
  const lastDay = new Map<string, number>();
  const used = new Set<string>();
  const rotation: Rotation = [];
  if (PLAYED.length < PLAYED_ONCE) throw new Error("PLAYED must list every day that runs once");
  const reserved = new Set([...PLAYED.flat(), ...LAST]);
  for (let day = 0; ; day++) {
    const today: AuthoredQuestion[] = (PLAYED[day] ?? []).map((id) =>
      pool.find((q) => q.id === id)!,
    );
    for (const q of today) used.add(q.id);
    for (const categories of today.length ? [] : slotsFor(day)) {
      const subjects = new Set(today.map(subject));
      const candidates = pool.filter(
        (q) =>
          !used.has(q.id) &&
          !reserved.has(q.id) &&
          sizes.get(q.id)! >= MIN_ANSWERS &&
          categories.includes(q.category) &&
          !subjects.has(subject(q)),
      );
      const score = (q: AuthoredQuestion) =>
        Math.min(IDEAL_GAP, day - (lastDay.get(q.family) ?? -IDEAL_GAP)) * 10 +
        (left.get(q.family)! / total.get(q.family)!) * 20 +
        // The first question of the day is an easy one.
        (today.length === 0 ? (3 - q.difficulty) * 4 : 0);
      const pick = candidates.toSorted((a, b) => score(b) - score(a))[0];
      if (!pick) {
        rotation.push({ slot: day + 1, questionIds: LAST });
        const dealt = new Set(rotation.flatMap((d) => d.questionIds));
        return { rotation, unused: pool.filter((q) => !dealt.has(q.id)).map((q) => q.id) };
      }
      today.push(pick);
      used.add(pick.id);
    }
    for (const q of today) {
      lastDay.set(q.family, day);
      left.set(q.family, left.get(q.family)! - 1);
    }
    rotation.push({ slot: day + 1, questionIds: today.map((q) => q.id) });
  }
}
