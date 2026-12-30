import { describe, expect, it } from "vitest";
import type { AcceptedAnswer } from "@/types/content";
import { matchTextAnswer } from "@/lib/validation/match";
import { editDistance, normalizeAnswer } from "@/lib/validation/normalize";
import { localContent } from "@/lib/questions/schedule";
import { evaluateAnswer } from "@/lib/questions/evaluate";

const answer = (canonical: string, ...aliases: string[]): AcceptedAnswer => ({
  key: normalizeAnswer(canonical),
  canonical,
  aliases,
  tier: "pawn",
  source: "curated",
  frequency: null,
  count: null,
});
const question = (
  answers: AcceptedAnswer[],
  extra: { exact?: boolean; rejects?: string[] } = {},
) => ({
  answers,
  exact: false,
  rejects: [],
  ...extra,
});
const give = (id: string, raw: string) => {
  const verdict = evaluateAnswer(localContent().questions.get(id)!, raw);
  return verdict.outcome === "correct" ? verdict.answer.canonical : verdict.outcome;
};

describe("normalizeAnswer", () => {
  it.each([
    ["  Ruy   Lopez ", "ruy lopez"],
    ["RUY LÓPEZ", "ruy lopez"],
    ["Réti", "reti"],
    ["Grünfeld", "grunfeld"],
    ["Møller", "moller"],
    ["Petrov’s Defence", "petrovs defense"],
    ["Petrov's Defense", "petrovs defense"],
    ["Caro–Kann", "caro kann"],
    ["Caro-Kann", "caro kann"],
    ["The Queen's Gambit", "queens gambit"],
    ["ｃａｒｌｓｅｎ", "carlsen"],
    ["U.S.A.", "u s a"],
    ["constructor", "constructor"],
    ["!!!", ""],
  ])("%s → %s", (raw, expected) => expect(normalizeAnswer(raw)).toBe(expected));
});

describe("editDistance", () => {
  it("counts insertions, deletions, substitutions and swaps", () => {
    expect(editDistance("kasparov", "kasparov")).toBe(0);
    expect(editDistance("kasprov", "kasparov")).toBe(1);
    expect(editDistance("kasparvo", "kasparov")).toBe(1);
    expect(editDistance("karpov", "kasparov")).toBe(3);
  });
  it("gives up beyond the limit", () =>
    expect(editDistance("pawn", "zugzwang", 2)).toBeGreaterThan(2));
});

describe("matchTextAnswer", () => {
  const champions = question([
    answer("Garry Kasparov", "Kasparov"),
    answer("Anatoly Karpov", "Karpov"),
    answer("Mikhail Tal", "Tal"),
  ]);

  it("matches canonical names and aliases", () => {
    expect(matchTextAnswer(champions, "garry kasparov")).toMatchObject({
      status: "match",
      via: "exact",
    });
    expect(matchTextAnswer(champions, "TAL")).toMatchObject({ status: "match", via: "exact" });
  });

  it("forgives a small typo", () => {
    expect(matchTextAnswer(champions, "Kasparav")).toMatchObject({ status: "match", via: "typo" });
  });

  it.each([
    ["world-champions", "kapablanka", "Capablanca"],
    ["world-champions", "jose raul kapablanca", "José Raúl Capablanca"],
    ["surname-c", "Carlson", "Carlsen"],
    ["openings-e4", "karo can", "Caro Kann"],
    ["openings-e4", "filidor", "Philidor"],
    ["openings-d4-nf6", "kings indain", "King's Indian"],
    ["ways-to-draw", "stalemat", "Stalemate"],
    ["surname-c", "Carlsen", null],
    ["openings-e4", "petroff defence", null],
  ])("%s: spells %s as %s", (id, raw, meant) =>
    expect(evaluateAnswer(localContent().questions.get(id)!, raw)).toMatchObject({
      outcome: "correct",
      meant,
    }),
  );

  it("does not care about capitals", () => {
    for (const question of localContent().questions.values()) {
      if (question.kind === "text") {
        for (const { canonical, aliases } of question.answers)
          for (const name of [canonical, ...aliases])
            for (const text of [name.toLowerCase(), name.toUpperCase()])
              if (normalizeAnswer(text) !== normalizeAnswer(name)) expect(text).toBe(name);
      } else
        for (const { canonical } of question.answers)
          for (const text of [canonical.toLowerCase(), canonical.toUpperCase()])
            expect(evaluateAnswer(question, text), `${question.id}: ${text}`).toMatchObject({
              outcome: "correct",
              answer: { canonical },
              meant: null,
            });
    }
  });

  it("accepts its own corrections when they are sent again", () => {
    let corrected = 0;
    for (const question of localContent().questions.values()) {
      if (question.kind !== "text" || question.exact) continue;
      // The best known, a middling and the most obscure answer of every question.
      const { answers } = question;
      for (const answer of [answers[0]!, answers[answers.length >> 1]!, answers.at(-1)!]) {
        const name = answer.aliases[0] ?? answer.canonical;
        const slip = name.slice(0, -2) + name.at(-1) + name.at(-2);
        const first = matchTextAnswer(question, slip);
        if (first.status !== "match" || first.via !== "typo") continue;
        corrected++;
        expect(matchTextAnswer(question, first.meant)).toEqual({
          status: "match",
          via: "exact",
          answer: first.answer,
        });
      }
    }
    expect(corrected).toBeGreaterThan(200);
  });

  it.each(["Tol", "Kaspar", "Morphy", "Gasparov", "x"])("does not stretch to accept %s", (raw) => {
    expect(matchTextAnswer(champions, raw).status).toBe("none");
  });

  it("takes the better-known answer when two are equally close", () => {
    const near = question([{ ...answer("Carlsson"), tier: "queen" }, answer("Carlsen")]);
    expect(matchTextAnswer(near, "Carlson")).toMatchObject({ answer: { canonical: "Carlsen" } });
    expect(matchTextAnswer(near, "Carlsson")).toMatchObject({ answer: { canonical: "Carlsson" } });
  });

  it("never typo-corrects a known wrong answer into a right one", () => {
    const q = question([answer("Karpov")], {
      rejects: ["Karpon"],
    });
    expect(matchTextAnswer(q, "Karpon")).toEqual({ status: "none" });
  });

  it("requires exact spelling for squares and matching digits everywhere", () => {
    expect(matchTextAnswer(question([answer("d4")], { exact: true }), "d5").status).toBe("none");
    expect(matchTextAnswer(question([answer("Chess960")]), "chess961").status).toBe("none");
  });
});

describe("the real question bank", () => {
  it.each([
    ["champions-before-1980", "Capablanca", "José Raúl Capablanca"],
    ["champions-before-1980", "botvinik", "Mikhail Botvinnik"],
    ["champions-before-1980", "kasparov", "incorrect"],
    ["champions-before-1980", "beyonce", "incorrect"],
    ["gm-india", "Anand", "Viswanathan Anand"],
    ["gm-india", "Vishy", "Viswanathan Anand"],
    ["gm-india", "praggnananda", "R Praggnanandhaa"],
    ["gm-india", "carlsen", "incorrect"],
    ["club-2800", "So", "Wesley So"],
    ["club-2800", "mvl", "Maxime Vachier-Lagrave"],
    ["club-2800", "fischer", "incorrect"],
    ["surname-c", "magnus", "Magnus Carlsen"],
    ["surname-c", "Carlson", "Magnus Carlsen"],
    ["surname-c", "caruana", "Fabiano Caruana"],
    ["surname-c", "kasparov", "incorrect"],
    ["women-players", "botez", "Alexandra Botez"],
    ["openings-e4", "sicilian", "Sicilian Defense"],
    ["openings-e4", "Najdorf", "Sicilian Defense"],
    ["openings-e4", "caro kann", "Caro-Kann Defense"],
    ["openings-e4", "Spanish", "Ruy Lopez"],
    ["openings-e4", "petroff defence", "Petrov's Defense"],
    ["openings-e4", "english opening", "incorrect"],
    ["openings-flank", "reti", "Réti Opening"],
    ["openings-flank", "queens gambit declined", "incorrect"],
    ["sicilian-variations", "sicilian dragon", "Dragon Variation"],
    ["sicilian-variations", "sveshnikov", "Lasker-Pelikan Variation"],
    ["openings-d4-nf6", "grunfeld", "Grünfeld Defense"],
    ["openings-d4-nf6", "KID", "King's Indian Defense"],
    ["openings-d4-nf6", "dutch", "incorrect"],
    ["gambits", "evans", "Evans Gambit"],
    ["ways-to-draw", "50 move rule", "Fifty-move rule"],
    ["ways-to-draw", "3 fold repetition", "Threefold Repetition"],
    ["two-knights", "E4", "e4"],
    ["two-bishops", "D3", "d3"],
    ["two-knights", "f4", "incorrect"],
    ["chess-pieces", "horse", "Knight"],
    ["chess-pieces", "checkers", "incorrect"],
    ["chess-player", "magnus", "Magnus Carlsen"],
    ["chess-streamers", "witty alien", "Witty Alien"],
    ["chess-player", "witty alien", "Witty Alien"],
    ["chess-streamers", "Witty_Alien", "Witty Alien"],
    ["chess-streamers", "chess", "incorrect"],
    ["chess-player", "hikaru", "Hikaru Nakamura"],
    ["chess-player", "gotham chess", "Levy Rozman"],
    ["piece-materials", "wooden", "Wood"],
    ["openings-any", "sicilian", "Sicilian Defense"],
    ["openings-any", "queens gambit", "Queen's Gambit"],
    ["openings-any", "london", "London System"],
    ["openings-any", "checkmate", "incorrect"],
    ["openings-e4", "kings pawn", "King's Pawn Game"],
    ["openings-e4", "fried liver", "Fried Liver Attack"],
    ["tournaments", "candidates", "Candidates Tournament"],
    ["number-one", "nakamura", "incorrect"],
    ["defenses-to-d4", "london system", "incorrect"],
    ["defenses-to-d4", "london", "incorrect"],
    ["defenses-to-d4", "queens gambit", "incorrect"],
    ["defenses-to-e4", "smith morra gambit", "incorrect"],
    ["defenses-to-e4", "london system", "incorrect"],
    // Setups either side can play count for Black.
    ["defenses-to-e4", "the cow", "Cow Opening"],
    ["defenses-to-e4", "bongcloud", "Bongcloud Attack"],
    ["defenses-to-e4", "hippo", "Hippopotamus Defense"],
    ["defenses-to-e4", "hedgehog", "Hedgehog System"],
    ["defenses-to-d4", "the cow", "Cow Opening"],
    ["defenses-to-d4", "bongcloud", "Bongcloud Attack"],
    ["defenses-to-d4", "hippo", "Hippopotamus Defense"],
    ["defenses-to-d4", "hedgehog", "Hedgehog System"],
    ["olympiad-golds", "USSR", "Soviet Union"],
    ["tactical-motifs", "zwichenzug", "Zwischenzug"],
    // Written the way it sounds.
    ["world-champions", "kapablanka", "José Raúl Capablanca"],
    ["world-champions", "steinits", "Wilhelm Steinitz"],
    ["openings-e4", "filidor", "Philidor Defense"],
    ["openings-e4", "karo can", "Caro-Kann Defense"],
    ["tactical-motifs", "discoverd atack", "Discovered Attack"],
    // Not a way to fish: unfinished names and other people's names stay wrong.
    ["world-champions", "kasp", "incorrect"],
    ["world-champions", "carl", "incorrect"],
    ["openings-e4", "sici", "incorrect"],
    ["gm-ukraine-baltics", "alexander kotov", "incorrect"],
  ])("%s: %s → %s", (id, raw, expected) =>
    expect(give(id, raw).toLowerCase()).toBe(expected.toLowerCase()),
  );
});
