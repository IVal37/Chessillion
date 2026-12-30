/**
 * Estimates how a day's scores will be spread before enough people have played to know.
 *
 *   npm run scores:estimate
 *
 * It draws players from real Chess.com ratings, has each of them play a day from the rotation, and
 * prints the normal curve that `lib/game/distribution.ts` uses. The ratings are
 * data. How a rating turns into answers is not: those assumptions are all in MODEL below.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { distanceForTier, scoringConfig } from "../lib/scoring/score";
import {
  CURRENT_SCORING_VERSION,
  MAX_DISTANCE,
  QUESTIONS_PER_CHALLENGE,
} from "../lib/scoring/config";
import { TIERS, type Question, type Rotation, type Tier } from "../types/content";
import { FIXTURES } from "./lib";

const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const data = path.join(FIXTURES, "..");
const bank = new Map(
  (read(path.join(data, "questions/bank.json")).questions as Question[]).map((q) => [q.id, q]),
);
const days = (read(path.join(data, "challenges/rotation.json")) as Rotation).map((day) =>
  day.questionIds.map((id) => bank.get(id)!),
);
const ratings: { from: number; players: number }[] = read(
  path.join(FIXTURES, "player-ratings.json"),
).chesscomRapid.histogram;

type Model = {
  /** The rating at which half of all players know an answer of this rarity to an easy question. */
  knownAt: Record<Tier, number>;
  /** How much each further step of question difficulty adds to that rating. */
  perDifficulty: number;
  /** How gradually knowledge grows with rating. */
  spread: number;
  /** Chance of one, two or three ideas before time runs out. The rarest one is submitted. */
  ideas: [number, number, number];
  /** Chance of drawing a blank, misspelling, or running out of time despite knowing an answer. */
  blank: number;
  /** Chance that someone who knows no answer still guesses a common one. */
  luckyGuess: number;
};

const MODEL: Model = {
  knownAt: { pawn: 100, knight: 500, bishop: 900, rook: 1400, queen: 2000, king: 2500 },
  perDifficulty: 200,
  spread: 250,
  ideas: [0.5, 0.3, 0.2],
  blank: 0.1,
  luckyGuess: 0.2,
};

/** The share of everyone's answers when it was never measured: the middle of the tier. */
const TYPICAL_SHARE: Record<Tier, number> = {
  pawn: 0.4,
  knight: 0.21,
  bishop: 0.085,
  rook: 0.022,
  queen: 0.003,
  king: 0.0004,
};

/** Repeats exactly, so the same inputs always print the same numbers. */
function generator(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function simulate(model: Model, players = 60_000) {
  const random = generator(64);
  const config = scoringConfig(CURRENT_SCORING_VERSION);
  const everyone = ratings.reduce((n, r) => n + r.players, 0);
  const drawRating = () => {
    let at = random() * everyone;
    for (const { from, players: n } of ratings) if ((at -= n) < 0) return from + random() * 100;
    return ratings.at(-1)!.from;
  };
  const knowing = (tier: Tier, difficulty: number, rating: number) => {
    const needed = model.knownAt[tier] + (difficulty - 1) * model.perDifficulty;
    return 1 / (1 + Math.exp((needed - rating) / model.spread));
  };
  /**
   * An answer's share already includes the people who do not know it. Dividing by how many do
   * know it leaves how readily it comes to mind for them, so that rarity is not counted twice.
   */
  const knownBy = new Map<string, number>();
  const comesToMind = (tier: Tier, difficulty: number, share: number) => {
    const key = tier + difficulty;
    const known =
      knownBy.get(key) ??
      ratings.reduce((n, g) => n + g.players * knowing(tier, difficulty, g.from + 50), 0) /
        everyone;
    knownBy.set(key, known);
    return share / known;
  };
  const answerOne = (question: Question, rating: number): Tier | null => {
    if (random() < model.blank) return null;
    const { difficulty } = question;
    const knows = Object.fromEntries(
      TIERS.map((t) => [t, knowing(t, difficulty, rating)]),
    ) as Record<Tier, number>;
    const known = question.answers
      .filter((a) => random() < knows[a.tier])
      .map((a) => ({
        tier: a.tier,
        weight: comesToMind(a.tier, difficulty, a.frequency || TYPICAL_SHARE[a.tier]),
      }));
    if (known.length === 0) return random() < model.luckyGuess ? "pawn" : null;
    const total = known.reduce((n, a) => n + a.weight, 0);
    const roll = random();
    const ideas = roll < model.ideas[0] ? 1 : roll < model.ideas[0] + model.ideas[1] ? 2 : 3;
    let best = 0;
    for (let i = 0; i < ideas; i++) {
      let at = random() * total;
      const idea = known.find((a) => (at -= a.weight) < 0) ?? known.at(-1)!;
      best = Math.max(best, TIERS.indexOf(idea.tier));
    }
    return TIERS[best]!;
  };
  const outcomes = new Map<Tier | null, number>();
  const scores = Array.from({ length: players }, () => {
    const rating = drawRating();
    return days[Math.floor(random() * days.length)]!.reduce((score, question) => {
      const tier = answerOne(question, rating);
      outcomes.set(tier, (outcomes.get(tier) ?? 0) + 1);
      return score + distanceForTier(tier, config);
    }, 0);
  }).sort((a, b) => a - b);
  const mean = scores.reduce((a, b) => a + b, 0) / players;
  const sd = Math.sqrt(scores.reduce((a, s) => a + (s - mean) ** 2, 0) / players);
  const at = (share: number) => scores[Math.floor(share * players)]!;
  /** What the tiers themselves say: each answer's share, added up over every question. */
  const intended = TIERS.map((tier) => {
    const shares = days.flat().map((question) => {
      const all = question.answers.map((a) => a.frequency || TYPICAL_SHARE[a.tier]);
      const own = all.filter((_, i) => question.answers[i]!.tier === tier);
      return own.reduce((a, b) => a + b, 0) / all.reduce((a, b) => a + b, 0);
    });
    return shares.reduce((a, b) => a + b, 0) / shares.length;
  });
  return {
    intended,
    mean,
    sd,
    quantiles: [0.1, 0.25, 0.5, 0.75, 0.9, 0.99].map(at),
    beaten: (score: number) => scores.filter((s) => s < score).length / players,
    outcomes: [null, ...TIERS].map(
      (t) => (outcomes.get(t) ?? 0) / players / QUESTIONS_PER_CHALLENGE,
    ),
  };
}

/**
 * The normal curve over the possible scores whose percentiles come closest to the simulated ones.
 * Scores have a long upper tail, so this centres below their plain mean.
 */
function fitNormal(beaten: (score: number) => number) {
  const scores = Array.from({ length: MAX_DISTANCE / 5 + 1 }, (_, i) => i * 5);
  const target = scores.map(beaten);
  let best = { mean: 0, sd: 0, error: Infinity, worst: 0 };
  for (let mean = 40; mean <= 300; mean++)
    for (let sd = 15; sd <= 150; sd++) {
      const heights = scores.map((s) => Math.exp(-((s - mean) ** 2) / (2 * sd * sd)));
      const total = heights.reduce((a, b) => a + b, 0);
      let below = 0;
      let error = 0;
      let worst = 0;
      heights.forEach((h, i) => {
        const off = Math.abs(below / total - target[i]!);
        error += off * off;
        worst = Math.max(worst, off);
        below += h;
      });
      if (error < best.error) best = { mean, sd, error, worst };
    }
  return best;
}

const percent = (n: number) => `${Math.round(n * 100)}%`;
function report(name: string, model: Model) {
  const r = simulate(model);
  console.log(
    `${name.padEnd(22)} mean ${r.mean.toFixed(0).padStart(3)}  sd ${r.sd.toFixed(0).padStart(3)}  ` +
      `10/25/50/75/90/99%: ${r.quantiles.join("/")}  a 65 beats ${percent(r.beaten(65))}`,
  );
  return r;
}

const base = report("estimate", MODEL);
const fit = fitNormal(base.beaten);
console.log(
  `  closest normal curve: mean ${fit.mean}, sd ${fit.sd} (off by at most ${percent(fit.worst)})`,
);
console.log(
  `  miss ${TIERS.join(" ")}: ${base.outcomes.map(percent).join(" ")}\n\nIf the assumptions are off:`,
);
const shifted = (by: number): Model => ({
  ...MODEL,
  knownAt: Object.fromEntries(TIERS.map((t) => [t, MODEL.knownAt[t] + by])) as Model["knownAt"],
});
report("players know more", shifted(-200));
report("players know less", shifted(200));
const first = report("first idea only", { ...MODEL, ideas: [1, 0, 0] });
report("always three ideas", { ...MODEL, ideas: [0, 0, 1] });
report("more blanks", { ...MODEL, blank: 0.25 });

// The model is only believable if first ideas are about as rare as the tiers claim.
const given = 1 - first.outcomes[0]!;
console.log(
  `\nshare of first ideas by tier (${TIERS.join(" ")})\n` +
    `  simulated ${first.outcomes
      .slice(1)
      .map((n) => percent(n / given))
      .join(" ")}\n` +
    `  intended  ${first.intended.map(percent).join(" ")}`,
);
