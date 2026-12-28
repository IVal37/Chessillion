import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "..");
export const FIXTURES = path.join(ROOT, "data/fixtures");
export const CACHE = path.join(ROOT, ".content-cache");

export function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

export function writeText(file: string, text: string) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  console.log(`wrote ${path.relative(ROOT, file)} (${(text.length / 1024).toFixed(0)} KB)`);
}

export function writeJson(file: string, value: unknown) {
  writeText(file, JSON.stringify(value, null, 1) + "\n");
}

export function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? undefined : process.argv[i + 1];
}

export const flag = (name: string) => process.argv.includes(`--${name}`);
export const today = () => new Date().toISOString().slice(0, 10);

export type OpeningsFixture = {
  source: string;
  license: string;
  commit: string;
  snapshotDate: string;
  /** [ECO code, name, PGN] */
  rows: [string, string, string][];
};

export type FrequencyFixture = {
  dataset: import("../types/content").Dataset & { sha256?: string };
  positions: Record<
    string,
    {
      line: string[];
      fen: string;
      total: number;
      moves: { uci: string; san: string; count: number }[];
    }
  >;
};

export type EvaluationFixture = {
  engine: { name: string; depth: number };
  positions: Record<
    string,
    { fen: string; evaluations: Record<string, import("../types/content").EngineScore> }
  >;
};

export type PlayerRow = {
  name: string;
  surname: string;
  /** Every federation or country the player has represented, most relevant first. */
  countries: string[];
  born: string | null;
  died: string | null;
  /** Year the grandmaster title was awarded; null for players without it. */
  title: number | null;
  woman: boolean;
  /** Number of Wikipedia editions with an article: a rough measure of fame. */
  links: number;
};

export type PlayersFixture = {
  sources: { name: string; url: string; license: string }[];
  retrievedAt: string;
  players: PlayerRow[];
};
