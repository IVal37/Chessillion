/**
 * Compiles data/authoring + data/fixtures into the frozen data/questions/bank.json and
 * data/challenges/rotation.json. Fails if anything is missing, ambiguous or inconsistent.
 *   npm run content:build [-- --report]
 */
import path from "node:path";
import { Chess } from "chess.js";
import { culture } from "../data/authoring/culture";
import { knowledge } from "../data/authoring/knowledge";
import { moves, sansOf } from "../data/authoring/moves";
import { openings } from "../data/authoring/openings";
import { peopleQuestions } from "../data/authoring/people";
import { notInFixture } from "../data/authoring/players";
import { rank } from "../data/authoring/rank";
import { buildRotation } from "../data/authoring/rotation";
import { trivia } from "../data/authoring/trivia";
import type { AuthoredMove, AuthoredText, OpeningSource } from "../data/authoring/types";
import { visionQuestions } from "../data/authoring/vision";
import { satisfies } from "../lib/chess/conditions";
import { legalMoves, toUci } from "../lib/chess/moves";
import { bestScore, isQualityMove } from "../lib/chess/quality";
import { validateContent } from "../lib/questions/validate";
import {
  CURRENT_SCORING_VERSION,
  MAX_QUALITY_LOSS_CP,
  MIN_REFERENCE_GAMES,
} from "../lib/scoring/config";
import { scoringConfig, tierForFrequency } from "../lib/scoring/score";
import { normalizeAnswer } from "../lib/validation/normalize";
import {
  TIERS,
  type AcceptedAnswer,
  type MoveQuestion,
  type TextQuestion,
  type Tier,
} from "../types/content";
import {
  FIXTURES,
  ROOT,
  flag,
  readJson,
  writeJson,
  writeText,
  type EvaluationFixture,
  type FrequencyFixture,
  type OpeningsFixture,
} from "./lib";

const openingRows = readJson<OpeningsFixture>(path.join(FIXTURES, "openings.json")).rows;
const frequencies = readJson<FrequencyFixture>(path.join(FIXTURES, "move-frequencies.json"));
const evaluations = readJson<EvaluationFixture>(path.join(FIXTURES, "engine-evaluations.json"));
const scoring = scoringConfig(CURRENT_SCORING_VERSION);

// ---------------------------------------------------------------- openings

const SUFFIX =
  /(?: (?:defense|opening|game|attack|gambit|variation|system|line|counter gambit|counter attack))+$/;
/** "Sicilian Defense" → "sicilian"; leaves names that are nothing but a suffix alone. */
const stem = (name: string) => normalizeAnswer(name).replace(SUFFIX, "");
const GENERIC = new Set(
  [
    "King's Pawn Game",
    "King's Pawn Opening",
    "Queen's Pawn Game",
    "Queen's Pawn",
    "King's Knight Opening",
    "Formation",
    "Global Opening",
    "Main Line",
    "Modern Line",
    "Normal Variation",
    "Open",
    "Closed",
    "Accepted",
    "Declined",
    "Classical Variation",
    "Modern Variations",
    "Retreat Variation",
    "Endgame Offer",
    "Endgame Variation",
    "Queen's Knight",
    "Knight Variation",
  ].map(normalizeAnswer),
);
const familyOf = (name: string) =>
  name
    .split(":")[0]!
    .split(",")[0]!
    .trim()
    .replace(/(?<!Queen's Gambit) (Accepted|Declined)$/, "");
const partsOf = (name: string) =>
  name
    .split(/[:,]/)
    .slice(1)
    .map((s) => s.trim())
    .filter((s) => s && !/^with /.test(s) && !/\d/.test(s));
const ALL_FAMILIES = new Set(openingRows.map((r) => stem(familyOf(r[1]))));

/**
 * The dataset also lists transpositions (an English reached via 1. e4, say). A family only belongs
 * to a move order if its shortest line and most of its named lines start that way.
 */
function belongs(family: string, fits: (pgn: string) => boolean): boolean {
  const lines = openingRows.filter((r) => familyOf(r[1]) === family).map((r) => r[2]);
  const shortest = lines.reduce((a, b) => (b.length < a.length ? b : a));
  return fits(shortest) && lines.filter(fits).length * 2 >= lines.length;
}

type Derived = { name: string; aliases: string[] };

function deriveOpenings(source: OpeningSource): Derived[] {
  const found = new Map<string, Set<string>>();
  const add = (name: string, alias?: string) => {
    if (!found.has(name)) found.set(name, new Set());
    if (alias) found.get(name)!.add(alias);
  };
  const fits = (pgn: string) =>
    source.kind === "families" &&
    (!source.prefix || pgn.startsWith(source.prefix)) &&
    !source.not?.some((p) => pgn.startsWith(p));
  const families = new Set(
    [...new Set(openingRows.map((r) => familyOf(r[1])))].filter(
      (f) => source.kind === "families" && belongs(f, fits),
    ),
  );
  for (const [, name, pgn] of openingRows) {
    if (source.kind === "families") {
      const family = familyOf(name);
      if (!fits(pgn) || !families.has(family) || GENERIC.has(normalizeAnswer(family))) continue;
      if (source.name && !source.name.test(family)) continue;
      add(family);
      if (source.name) continue;
      // Naming a well-known line counts as naming its opening, unless it is another opening's name.
      for (const part of partsOf(name)) {
        if (
          !GENERIC.has(normalizeAnswer(part)) &&
          !ALL_FAMILIES.has(stem(part)) &&
          stem(part).length > 3
        )
          add(family, part);
      }
    } else if (source.kind === "variations") {
      if (![source.family].flat().includes(familyOf(name))) continue;
      const [first, ...rest] = partsOf(name);
      if (!first) continue;
      const variation = first.replace(/ (Accepted|Declined|Deferred)$/, "");
      if (GENERIC.has(normalizeAnswer(variation)) && !/^(Open|Closed|Classical)/.test(variation))
        continue;
      add(variation);
      for (const part of rest) if (!GENERIC.has(normalizeAnswer(part))) add(variation, part);
    } else if (source.kind === "named") {
      for (const part of [name.split(":")[0]!, ...partsOf(name)]) {
        const plain = part.split(",")[0]!.trim();
        if (source.name.test(plain) && !GENERIC.has(normalizeAnswer(plain))) add(plain);
      }
    } else {
      if (source.prefix && !new RegExp(`^${source.prefix}`).test(pgn)) continue;
      for (const part of [name.split(":")[0]!, ...partsOf(name)]) {
        const gambit = part
          .split(",")[0]!
          .trim()
          .replace(/ (Accepted|Declined|Deferred)$/, "");
        if (!/gambit$/i.test(gambit) || /^(Countergambit|Gambit)$/i.test(gambit)) continue;
        if (!source.name || source.name.test(gambit)) add(gambit);
      }
    }
  }
  return [...found].map(([name, aliases]) => ({ name, aliases: [...aliases] }));
}

// ---------------------------------------------------------------- text questions

type Draft = { canonical: string; tier: Tier; firm: Set<string>; soft: Set<string> };

function buildText(q: AuthoredText): TextQuestion {
  const drafts: Draft[] = [];
  for (const tier of TIERS) {
    for (const line of q.tiers[tier] ?? []) {
      const [canonical, ...aliases] = line.split("|").map((s) => s.trim());
      drafts.push({
        canonical: canonical!,
        tier,
        firm: new Set([canonical!, ...aliases].map(normalizeAnswer)),
        soft: new Set(),
      });
    }
  }

  const listed = new Set(drafts.flatMap((d) => [...d.firm]));
  for (const name of q.tail ?? []) {
    const key = normalizeAnswer(name);
    if (!key || listed.has(key)) continue;
    listed.add(key);
    drafts.push({
      canonical: name[0]!.toUpperCase() + name.slice(1),
      tier: "queen",
      firm: new Set([key]),
      soft: new Set(),
    });
  }

  if (q.people) {
    for (const d of drafts) {
      for (const name of q.short?.[normalizeAnswer(d.canonical)] ?? []) d.soft.add(name);
      const words = normalizeAnswer(d.canonical).split(" ");
      if (words.length < 2) continue;
      d.soft.add([...words.slice(1), words[0]].join(" "));
      d.soft.add([words.at(-1), ...words.slice(0, -1)].join(" "));
      if (words.at(-1)!.length > 2) d.soft.add(words.at(-1)!);
      const initialled = words.filter((w) => w.length > 1);
      if (initialled.length < words.length && initialled.join("").length > 3)
        d.soft.add(initialled.join(" "));
    }
  }

  if (q.openings) {
    const { source, rest } = q.openings;
    const owners = new Map(drafts.flatMap((d) => [...d.firm].map((name) => [name, d] as const)));
    for (const { name, aliases } of deriveOpenings(source)) {
      const key = normalizeAnswer(name);
      let draft = owners.get(key) ?? owners.get(stem(name));
      if (!draft) {
        draft = { canonical: name, tier: rest, firm: new Set([key]), soft: new Set() };
        drafts.push(draft);
        owners.set(key, draft);
      }
      draft.soft.add(key);
      for (const alias of aliases) {
        draft.soft.add(normalizeAnswer(alias));
        if (stem(alias).length > 3) draft.soft.add(stem(alias));
      }
    }
    const shortNames = source.kind === "variations" ? source.shortNames.map(normalizeAnswer) : [];
    for (const d of drafts) {
      for (const name of [...d.firm]) {
        const base = stem(name);
        if (base.length < 3 || GENERIC.has(base)) continue;
        const endings =
          source.kind === "gambits"
            ? ["", "gambit"]
            : ["", "defense", "opening", "game", "variation", "system", "line", "attack"];
        for (const ending of endings) d.soft.add(`${base} ${ending}`.trim());
        for (const short of shortNames) {
          for (const form of [name, base]) {
            d.soft.add(`${short} ${form}`);
            d.soft.add(`${form} ${short}`);
          }
        }
      }
    }
  }

  // Authored names win. A short name that fits several answers goes to the best-known one, which
  // is also worth the least, so a player is never punished for saying only a surname.
  const firmOwner = new Map<string, Draft>();
  for (const d of drafts)
    for (const name of d.firm) if (!firmOwner.has(name)) firmOwner.set(name, d);
  const rejected = new Set((q.rejects ?? []).map(normalizeAnswer));
  const softOwner = new Map<string, Draft>();
  for (const d of drafts) {
    for (const name of d.soft)
      if (name && !firmOwner.has(name) && !softOwner.has(name) && !rejected.has(name))
        softOwner.set(name, d);
  }

  const answers: AcceptedAnswer[] = [];
  for (const d of drafts) {
    const key = normalizeAnswer(d.canonical);
    if (firmOwner.get(key) !== d) continue;
    const names = [
      ...[...d.firm].filter((name) => firmOwner.get(name) === d),
      ...[...d.soft].filter((name) => softOwner.get(name) === d),
    ];
    answers.push({
      key,
      canonical: d.canonical,
      aliases: [...new Set(names)].filter((a) => a !== key).sort(),
      tier: d.tier,
      source: "curated",
      frequency: null,
      count: null,
    });
  }
  const guards = [...new Set((q.guards ?? []).map(normalizeAnswer))].filter(
    (name) =>
      name.length > 3 && !firmOwner.has(name) && !softOwner.has(name) && !rejected.has(name),
  );

  return {
    kind: "text",
    id: q.id,
    version: 1,
    category: q.category,
    prompt: q.prompt,
    board: q.board ?? null,
    difficulty: q.difficulty,
    exact: q.exact ?? false,
    rejects: [...(q.rejects ?? []), ...guards],
    answers,
    dataset: null,
  };
}

// ---------------------------------------------------------------- move questions

function buildMove(q: AuthoredMove): MoveQuestion {
  const line = "line" in q.position ? q.position.line : null;
  let fen: string;
  if ("fen" in q.position) fen = q.position.fen;
  else {
    const chess = new Chess();
    sansOf(q.position.line).forEach((san) => chess.move(san));
    fen = chess.fen();
  }
  const legal = legalMoves(fen);
  const san = (move: { san: string }) => move.san;

  let validation: MoveQuestion["validation"];
  let qualifying = legal;
  if (q.rule.type === "condition") {
    const { condition } = q.rule;
    validation = { mode: "CONDITION", condition };
    qualifying = legal.filter((m) => satisfies(m, condition));
  } else if (q.rule.type === "any") {
    validation = { mode: "ANY_LEGAL_MOVE" };
  } else if (q.rule.type === "listed") {
    validation = { mode: "LISTED_MOVES" };
    qualifying = legal.filter((m) => q.ranked!.includes(m.san));
  } else {
    const evaluated = evaluations.positions[line!];
    if (!evaluated || evaluated.fen !== fen) throw new Error(`${q.id}: run content:evaluate first`);
    const best = bestScore(Object.values(evaluated.evaluations));
    qualifying = legal.filter((m) =>
      isQualityMove(best, evaluated.evaluations[toUci(m)]!, MAX_QUALITY_LOSS_CP),
    );
    validation = {
      mode: "QUALITY_FILTERED_MOVE",
      maxLossCp: MAX_QUALITY_LOSS_CP,
      engine: evaluations.engine,
      evaluations: evaluated.evaluations,
    };
  }

  const reference = q.ranked ? undefined : frequencies.positions[line ?? ""];
  let answers: AcceptedAnswer[];
  if (q.ranked) {
    const expected = qualifying.map(san).sort().join(" ");
    if (expected !== q.ranked.toSorted().join(" "))
      throw new Error(`${q.id}: rank exactly these moves: ${expected}`);
    const tiers = rank(q.ranked);
    const tierOf = new Map(TIERS.flatMap((t) => (tiers[t] ?? []).map((m) => [m, t] as const)));
    answers = q.ranked.map((name) => ({
      key: toUci(qualifying.find((m) => m.san === name)!),
      canonical: name,
      aliases: [],
      tier: tierOf.get(name)!,
      source: "curated",
      frequency: null,
      count: null,
    }));
  } else {
    if (!reference || reference.fen !== fen) throw new Error(`${q.id}: run content:games first`);
    if (reference.total < MIN_REFERENCE_GAMES)
      throw new Error(`${q.id}: only ${reference.total} reference games`);
    const countOf = new Map(reference.moves.map((m) => [m.uci, m.count]));
    const counted = qualifying.map((m) => ({ m, count: countOf.get(toUci(m))! }));
    // The reference population is every game in which a qualifying move was played.
    const population = counted.reduce((sum, c) => sum + c.count, 0);
    answers = counted
      .sort((a, b) => b.count - a.count || a.m.san.localeCompare(b.m.san))
      .map(({ m, count }) => ({
        key: toUci(m),
        canonical: m.san,
        aliases: [],
        tier: tierForFrequency(count / population, scoring),
        source: "database",
        frequency: count / population,
        count,
      }));
  }

  const { sha256: _checksum, ...dataset } = frequencies.dataset;
  void _checksum;
  return {
    kind: "move",
    id: q.id,
    version: 1,
    category: q.category,
    prompt: q.prompt,
    board: q.board ?? null,
    difficulty: q.difficulty,
    fen,
    validation,
    answers,
    dataset: reference
      ? { ...dataset, filters: { ...dataset.filters, line: line || "starting position" } }
      : null,
  };
}

const text = [
  ...peopleQuestions,
  ...culture,
  ...trivia,
  ...openings,
  ...knowledge,
  ...visionQuestions,
];
const { rotation, unused } = buildRotation([...text, ...moves]);
const scheduled = new Set(rotation.flatMap((day) => day.questionIds));
const questions = [...text.map(buildText), ...moves.map(buildMove)];

if (flag("report")) {
  for (const q of questions) {
    console.log(`\n${q.id} (${q.answers.length})`);
    for (const tier of TIERS)
      console.log(
        `  ${tier.padEnd(9)} ${q.answers
          .filter((a) => a.tier === tier)
          .map((a) => a.canonical)
          .join("; ")}`,
      );
  }
}
if (notInFixture.size) console.log(`Not in the players fixture: ${[...notInFixture].join(", ")}`);
validateContent({ questions }, rotation);
writeText(
  path.join(ROOT, "data/questions/bank.json"),
  `{"questions":[\n${questions.map((q) => JSON.stringify(q)).join(",\n")}\n]}\n`,
);
writeJson(path.join(ROOT, "data/challenges/rotation.json"), rotation);
console.log(
  `${questions.length} questions, ${rotation.length} challenges, all valid. ` +
    `${questions.length - scheduled.size} in reserve${unused.length ? `: ${unused.join(", ")}` : ""}`,
);
