import { readFileSync } from "node:fs";
import path from "node:path";
import type { PlayersFixture, PlayerRow } from "../../scripts/lib";
import { normalizeAnswer } from "../../lib/validation/normalize";
import { list, rank } from "./rank";
import type { AnswerLine, AuthoredText } from "./types";

/**
 * Players in the order a casual fan is likely to think of them, with the short names people type.
 * Everyone else follows, ordered by how many Wikipedia editions cover them.
 */
export const FAME = list(`
Magnus Carlsen | Magnus; Hikaru Nakamura | Hikaru | GMHikaru; Garry Kasparov | Gary Kasparov | Garry | Gary
Bobby Fischer | Robert Fischer | Bobby; Gukesh Dommaraju | Gukesh | Gukesh D | D Gukesh
Viswanathan Anand | Vishy Anand | Vishy | Anand; Anatoly Karpov; Levy Rozman | GothamChess | Gotham Chess | Gotham | Levy
Judit Polgár | Judith Polgar | Judit | Judith; Mikhail Tal | Misha Tal; Fabiano Caruana | Fabi | Fabiano
Paul Morphy; Hans Niemann | Hans Moke Niemann | Hans; Ding Liren | Ding; José Raúl Capablanca | Capablanca | Capa
Boris Spassky; Alexandra Botez | Alex Botez; Alireza Firouzja | Alireza; Ian Nepomniachtchi | Nepo | Nepomniachi | Nepomniachi Ian | Yan Nepomniachtchi
R Praggnanandhaa | Praggnanandhaa | Pragg | Praggnanandha | Rameshbabu Praggnanandhaa; Vladimir Kramnik
Emanuel Lasker; Alexander Alekhine | Alexandre Alekhine; Mikhail Botvinnik; Wilhelm Steinitz | William Steinitz
Daniel Naroditsky | Danya | Naroditsky | Danya Naroditsky; Wesley So; Anish Giri | Anish; Levon Aronian | Levon
Hou Yifan | Yifan; Javokhir Sindarov | Javokhir; Tigran Petrosian; Sergey Karjakin | Sergei Karjakin; Susan Polgar | Zsuzsa Polgar | Susan
Max Euwe; Vasily Smyslov | Vassily Smyslov; Viktor Korchnoi | Victor Korchnoi; Veselin Topalov; Maxime Vachier-Lagrave | MVL
Anna Cramling; Andrea Botez; Alexandra Kosteniuk; Aron Nimzowitsch | Aaron Nimzowitsch | Nimzovich; Arjun Erigaisi | Arjun
Philidor | François-André Danican Philidor | Francois Andre Philidor | Andre Philidor; Vasyl Ivanchuk | Vassily Ivanchuk | Vasily Ivanchuk | Chucky
Nigel Short; Shakhriyar Mamedyarov | Shakh Mamedyarov | Shakh; Nodirbek Abdusattorov | Nodirbek; Ju Wenjun | Wenjun
Alexander Grischuk | Sasha Grischuk; Richárd Rapport; Vera Menchik; Sofia Polgar | Zsofia Polgar; Paul Keres; David Bronstein; Akiba Rubinstein
Siegbert Tarrasch; Bent Larsen; Miguel Najdorf; Adolf Anderssen; Howard Staunton; Boris Gelfand; Peter Svidler; Teimour Radjabov
Vidit Gujrathi | Vidit; Jan-Krzysztof Duda | Duda; Nihal Sarin | Nihal; Koneru Humpy | Humpy Koneru | Humpy; Vincent Keymer; Anna Muzychuk
Nona Gaprindashvili | Nona; Maia Chiburdanidze | Maya Chiburdanidze; Yasser Seirawan; Michael Adams | Mickey Adams; Peter Leko; Gata Kamsky; Alexei Shirov
Samuel Reshevsky | Sammy Reshevsky; Reuben Fine; Richard Réti; Savielly Tartakower | Xavier Tartakower; Frank Marshall; Mikhail Chigorin
Leinier Domínguez | Leinier Dominguez Perez; Abhimanyu Mishra | Abhi Mishra; Faustino Oro; Vaishali Rameshbabu | Vaishali; Divya Deshmukh | Divya; Tania Sachdev | Tania
Eric Hansen; Aman Hambleton | Aman; Eric Rosen; Ben Finegold; Anna Rudolf; Qiyu Zhou | Nemo Zhou | Nemo | akaNemsko; Dina Belenkaya | Dina
Sam Shankland | Samuel Shankland; Wei Yi; Daniil Dubov | Dubov; Pentala Harikrishna | Harikrishna; Ruslan Ponomariov; Rustam Kasimdzhanov; Alexander Khalifman
Lei Tingjie | Tingjie; Tan Zhongyi | Zhongyi; Aleksandra Goryachkina; Mariya Muzychuk | Maria Muzychuk; Kateryna Lagno; Harika Dronavalli | Harika; Irina Krush
Johannes Zukertort; Gioachino Greco | Greco; Ruy López de Segura | Ruy Lopez | Ruy Lopez de Segura; Harry Nelson Pillsbury | Pillsbury; Efim Bogoljubow | Bogoljubov; Jan Timman; Alexander Morozevich
Efim Geller; Lajos Portisch; Svetozar Gligorić; Mark Taimanov; Jennifer Shahade; Maurice Ashley; Simon Williams | Ginger GM | GingerGM; Danny King | Daniel King; Danny Rensch | Daniel Rensch
Bibisara Assaubayeva | Bibisara; Zhu Jiner; Alice Lee; Carissa Yip; Xie Jun; Anna Ushenina; Antoaneta Stefanova; Zhu Chen; Xu Yuhua; Elisabeth Pähtz; Pia Cramling
Jorden van Foreest; Parham Maghsoodloo; Bassem Amin; Eugene Torre; Lê Quang Liêm | Le Quang Liem | Liem Le; David Howell; Luke McShane; Jon Ludvig Hammer; Simen Agdestein; Aryan Tari
David Navara; Radosław Wojtaszek; Andrey Esipenko; Vladislav Artemiev; Vladimir Fedoseev; Dmitry Andreikin; Yu Yangyi; Wang Hao; Bu Xiangzhi; Yağız Kaan Erdoğmuş | Yagiz Kaan Erdogmus | Yagiz Erdogmus
Isaac Boleslavsky; Pal Benko; Larry Evans; Robert Byrne; Walter Browne; Joel Benjamin; Jeffery Xiong; Ray Robson; Samuel Sevian | Sam Sevian; Awonder Liang; Volodar Murzin
Yuri Averbakh; Lev Polugaevsky; Wolfgang Uhlmann; Artur Yusupov; Alexander Beliavsky; Ulf Andersson; Vlastimil Hort; Henrique Mecking; Friðrik Ólafsson | Fridrik Olafsson
Joseph Henry Blackburne; Louis Paulsen; Carl Schlechter; Dawid Janowski | David Janowski; Géza Maróczy; Salo Flohr; László Szabó; Sultan Khan | Mir Sultan Khan; Rashid Nezhmetdinov
Ernst Grünfeld; Rudolf Spielmann; Isidor Gunsberg; Louis-Charles Mahé de La Bourdonnais | La Bourdonnais; Alexander McDonnell; Jacques Mieses; Milan Vidmar; Tony Miles | Anthony Miles; John Nunn; Raymond Keene
`);

const fixture = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, "../fixtures/players.json"), "utf8"),
) as PlayersFixture;

const key = (line: string) => normalizeAnswer(line.split("|")[0]!);
const byName = new Map<string, PlayerRow>();
for (const p of fixture.players) if (!byName.has(key(p.name))) byName.set(key(p.name), p);

const fame = new Map(FAME.map((line, i) => [key(line), { line, i }]));
/** "Philidor" is listed by his short name, so map him back to his full entry. */
const PHILIDOR = "francois andre danican philidor";
fame.set(PHILIDOR, fame.get("philidor")!);

export type Player = PlayerRow & {
  bornYear: number;
  /** Approximate age when the grandmaster title was awarded. */
  titleAge: number | null;
};

const enrich = (p: PlayerRow): Player => {
  const bornYear = Number(p.born?.slice(0, 4) ?? Number.NaN);
  const month = Number(p.born?.slice(5, 7) || 6);
  return { ...p, bornYear, titleAge: p.title ? p.title - bornYear - (month > 9 ? 1 : 0) : null };
};

/** Every name a player might reasonably be given, as an authored answer line. */
function lineFor(p: PlayerRow): AnswerLine {
  const listed = fame.get(key(p.name))?.line;
  const names = listed ? listed.split("|").map((s) => s.trim()) : [p.name];
  if (!names.includes(p.name)) names.push(p.name);
  return names.join(" | ");
}

/** Short names shared with somebody better known go to the better-known player. */
function shortNames(p: PlayerRow): string[] {
  const words = normalizeAnswer(p.name).split(" ");
  const surname = normalizeAnswer(p.surname);
  const familyFirst = surname === words.join(" ") || surname.split(" ").length > 1;
  const names = familyFirst ? [words[0]!, words.at(-1)!, surname] : [surname, words.at(-1)!];
  return names.filter((n) => n.length > 1);
}

/** People known for something other than chess can have many articles, so grandmasters go first. */
const order = (p: PlayerRow) =>
  fame.get(key(p.name))?.i ?? 1000 - Math.min(p.links, 99) * 5 + (p.title ? 0 : 600);
const all: Player[] = [...byName.values()].map(enrich).sort((a, b) => order(a) - order(b));
const STARS = all.filter((p) => order(p) < 130);

const COUNTRY_NAMES: Record<string, string> = {
  "People's Republic of China": "China",
  "Russian Empire": "Russia",
  "West Germany": "Germany",
  "East Germany": "Germany",
  "Socialist Federal Republic of Yugoslavia": "Yugoslavia",
  "Serbia and Montenegro": "Serbia",
  "Republic of Ireland": "Ireland",
  "Chinese Taipei": "Taiwan",
};
export const from = (...countries: string[]) => {
  const wanted = new Set(countries);
  return (p: PlayerRow) => p.countries.some((c) => wanted.has(COUNTRY_NAMES[c] ?? c));
};
export const grandmaster = (p: PlayerRow) => p.title !== null;
const surnameStarts = (letters: RegExp) => (p: PlayerRow) =>
  letters.test(normalizeAnswer(p.surname)[0] ?? "");
/**
 * Surname initials. Also accepts the last word of a famous name whose family name comes first or
 * is hyphenated (Liren, Lagrave), but those are never the obvious answer.
 */
export const initial = (letters: RegExp) => ({
  where: (p: PlayerRow) =>
    surnameStarts(letters)(p) ||
    (fame.has(key(p.name)) && letters.test(key(p.name).split(" ").at(-1)![0]!)),
  obvious: surnameStarts(letters),
});

export type PeopleQuestion = {
  id: string;
  family: string;
  prompt: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** Everyone in the fixture who qualifies… */
  where?: (p: Player) => boolean;
  /** …or exactly these people, by name. Unknown names fail the build. */
  names?: string;
  /** Extra answers for people who are not in the fixture, best known first. */
  also?: string;
  /** Where those come among the others, by `order`. After everybody else unless given. */
  alsoAt?: number;
  not?: string;
  /** Anyone failing this still counts, but ranks behind everybody who passes. */
  obvious?: (p: Player) => boolean;
};

/** Names written in the lists that the fixture does not know. Printed by the build to catch typos. */
export const notInFixture = new Set<string>();

export function people(q: PeopleQuestion): AuthoredText {
  const without = new Set(list(q.not ?? "").map(key));
  const named: Player[] = [];
  const extra = list(q.also ?? "");
  for (const name of list(q.names ?? "")) {
    const p = byName.get(key(name) === "philidor" ? PHILIDOR : key(name));
    if (p) named.push(enrich(p));
    else {
      extra.push(name);
      notInFixture.add(name);
    }
  }
  const chosen = new Map<string, Player>();
  for (const p of [...named, ...(q.where ? all.filter(q.where) : [])])
    if (!without.has(key(p.name))) chosen.set(key(p.name), p);
  const place = (p: Player) => order(p) + (q.obvious && !q.obvious(p) ? 500 : 0);
  const players = [...chosen.values()].sort((a, b) => place(a) - place(b));
  const lines = [
    ...players.map((p) => ({ line: lineFor(p), at: place(p) })),
    ...extra
      .filter((line) => !chosen.has(key(line)))
      .map((line) => ({ line, at: fame.get(key(line))?.i ?? q.alsoAt ?? 2000 })),
  ]
    .sort((a, b) => a.at - b.at)
    .map(({ line }) => line);
  const short = Object.fromEntries(players.map((p) => [key(lineFor(p)), shortNames(p)]));
  return {
    kind: "text",
    id: q.id,
    family: q.family,
    category: "trivia",
    prompt: q.prompt,
    difficulty: q.difficulty,
    people: true,
    tiers: rank(lines),
    short,
    // Famous players who do not qualify must never be reached by a "typo" of somebody else.
    guards: STARS.filter((p) => !chosen.has(key(p.name))).flatMap((p) => [
      p.name,
      ...shortNames(p),
    ]),
  };
}
