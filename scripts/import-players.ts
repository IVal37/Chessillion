/**
 * Builds data/fixtures/players.json: every grandmaster on Wikipedia's list (country, birth, title
 * year), plus well-known players without the title, with a popularity signal from Wikidata.
 *   npm run content:players [-- --refresh]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { FIXTURES, ROOT, flag, writeJson, type PlayerRow, type PlayersFixture } from "./lib";

const CACHE = path.join(ROOT, ".content-cache", "players");
const USER_AGENT = "chess-trivia-builder/1.0 (offline data preparation)";
const WIKITEXT =
  "https://en.wikipedia.org/w/api.php?action=parse&prop=wikitext&format=json&redirects=1&page=List_of_chess_grandmasters";
/** People whose occupation is chess player and who have an English Wikipedia article. */
const PLAYERS_QUERY = `SELECT ?p ?article (MIN(?bb) AS ?b) (MIN(?dd) AS ?d) (SAMPLE(?gg) AS ?g) (SAMPLE(?s) AS ?sl)
  (GROUP_CONCAT(DISTINCT ?cl; separator="|") AS ?countries) WHERE {
  ?p wdt:P106 wd:Q10873124; wdt:P569 ?bb; wikibase:sitelinks ?s.
  ?article schema:about ?p; schema:isPartOf <https://en.wikipedia.org/>.
  OPTIONAL { ?p wdt:P570 ?dd } OPTIONAL { ?p wdt:P21 ?gg }
  OPTIONAL { ?p wdt:P1532 ?c. ?c rdfs:label ?cl. FILTER(LANG(?cl) = "en") }
} GROUP BY ?p ?article`;

/** Occupied with chess on Wikidata, but famous for something else entirely. */
const NOT_PLAYERS = new Set(
  "Aleister Crowley;Demis Hassabis;Vladimir Nabokov;Boris Becker;Bonar Law;Marcel Duchamp;Peter Thiel;Alan Turing;Stefan Zweig;Lennox Lewis;Vitali Klitschko;Wladimir Klitschko;Ludwig Wittgenstein;Charles I of England;Napoleon;Benjamin Franklin;Woody Harrelson;Humphrey Bogart;Stanley Kubrick;John von Neumann;Claude Shannon;Howard Stern;RZA;Bill Gates;Ray Charles;Salah Mohamed;Che Guevara;Fidel Castro;Leo Tolstoy;Karl Marx;Ivan the Terrible;Voltaire;Jean-Jacques Rousseau;Sergei Prokofiev;Simon Sebag Montefiore;Kenneth Rogoff;Ian Fleming;Pokimane;MoistCr1tikal;Carmen Kass;Wolfgang von Kempelen;Arkady Dvorkovich;Jean-Christophe Yoccoz;Janusz Korwin-Mikke;Quique Setién".split(
    ";",
  ),
);

async function cached(name: string, url: string, accept: string): Promise<string> {
  const file = path.join(CACHE, name);
  if (existsSync(file) && !flag("refresh")) return readFileSync(file, "utf8");
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: accept } });
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  const body = await response.text();
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, body);
  return body;
}

const plain = (s: string) => s.replace(/ \([^)]*\)$/, "").trim();
const day = (s: string | undefined) => /\d{4}(-\d\d-\d\d)?/.exec(s ?? "")?.[0] ?? null;
const PARTICLES = new Set("van von de der den del di da la le du ter ten dos el al".split(" "));
function surnameOf(name: string): string {
  const words = name.split(" ");
  let i = words.length - 1;
  while (i > 1 && PARTICLES.has(words[i - 1]!.toLowerCase())) i--;
  return words.slice(i).join(" ");
}

type WikidataRow = Record<
  "p" | "article" | "b" | "d" | "g" | "sl" | "countries",
  { value: string }
>;

async function main() {
  const wikitext = (
    JSON.parse(await cached("grandmasters.json", WIKITEXT, "application/json")) as {
      parse: { wikitext: { "*": string } | string };
    }
  ).parse.wikitext;
  const page = (typeof wikitext === "string" ? wikitext : wikitext["*"])
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[\s\S]*?<\/ref>/g, "");
  const wikidata = (
    JSON.parse(
      await cached(
        "wikidata.json",
        `https://query.wikidata.org/sparql?query=${encodeURIComponent(PLAYERS_QUERY)}`,
        "application/sparql-results+json",
      ),
    ) as { results: { bindings: Partial<WikidataRow>[] } }
  ).results.bindings;

  const known = new Map(
    wikidata.map((row) => [
      decodeURIComponent(row.article!.value.split("/wiki/")[1]!).replace(/_/g, " "),
      row,
    ]),
  );
  const rows = new Map<string, PlayerRow>();
  for (const line of page.split(/\n\|-/).slice(1)) {
    const cells = line
      .replace(/^[^\n]*\n\|/, "")
      .split(/\|\||\n\|/)
      .map((c) => c.trim());
    const link = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/.exec(cells[0] ?? "");
    const display = link ? (link[2] ?? link[1]!) : (cells[0] ?? "").replace(/[[\]']/g, "");
    if (!display.includes(",") && !link) continue;
    const [surname, first] = display.split(",").map((s) => s.trim());
    const article = link?.[1] ?? null;
    const name = article ? plain(article) : `${first ?? ""} ${surname}`.trim();
    const federation = plain(
      /\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/.exec(cells[6] ?? "")?.[1] ?? cells[6] ?? "",
    );
    const later = [
      ...(cells[8] ?? "").matchAll(
        /(?:later|currently|then|formerly|now)[^[;,]*\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g,
      ),
    ].map((m) => m[1]!);
    const extra = article ? known.get(article) : undefined;
    const id = article ?? name;
    if (!name || rows.has(id)) continue;
    rows.set(id, {
      name,
      surname: surname!,
      countries: [
        ...new Set([federation, ...later, ...(extra?.countries?.value.split("|") ?? [])]),
      ].filter(Boolean),
      born: day(cells[2]),
      died: day(cells[4]) ?? day(extra?.d?.value),
      title: Number(/\d{4}/.exec(cells[5] ?? "")?.[0]) || null,
      woman: /F\s*$/.test(cells[7] ?? ""),
      links: Number(extra?.sl?.value ?? 0),
    });
  }
  const grandmasters = rows.size;
  for (const [article, row] of known) {
    const name = plain(article);
    const links = Number(row.sl!.value);
    if (rows.has(article) || NOT_PLAYERS.has(name) || name.startsWith("List of") || links < 8)
      continue;
    rows.set(article, {
      name,
      surname: surnameOf(name),
      countries: row.countries?.value.split("|").filter(Boolean) ?? [],
      born: day(row.b?.value),
      died: day(row.d?.value),
      title: null,
      woman: row.g?.value.endsWith("Q6581072") ?? false,
      links,
    });
  }
  const players = [...rows.values()].sort(
    (a, b) => b.links - a.links || a.name.localeCompare(b.name),
  );
  const fixture: PlayersFixture = {
    sources: [
      {
        name: "Wikipedia: List of chess grandmasters",
        url: "https://en.wikipedia.org/wiki/List_of_chess_grandmasters",
        license: "CC BY-SA 4.0",
      },
      { name: "Wikidata", url: "https://www.wikidata.org", license: "CC0 1.0" },
    ],
    retrievedAt: new Date().toISOString().slice(0, 10),
    players,
  };
  writeJson(path.join(FIXTURES, "players.json"), fixture);
  console.log(`${grandmasters} grandmasters and ${players.length - grandmasters} other players`);
}

await main();
