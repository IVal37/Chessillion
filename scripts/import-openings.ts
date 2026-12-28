/**
 * Snapshots the CC0 lichess-org/chess-openings dataset into data/fixtures/openings.json.
 *   npm run content:openings                 latest commit on GitHub
 *   npm run content:openings -- --ref <sha>  a specific commit
 */
import path from "node:path";
import { FIXTURES, arg, today, writeJson, type OpeningsFixture } from "./lib";

const API = "https://api.github.com/repos/lichess-org/chess-openings";

async function get(url: string, accept: string) {
  const res = await fetch(url, {
    headers: { Accept: accept, "User-Agent": "chess-trivia-builder/1.0" },
  });
  if (!res.ok) throw new Error(`${url} responded ${res.status}`);
  return res.text();
}

const commit =
  arg("ref") ?? (await get(`${API}/commits/master`, "application/vnd.github.sha")).trim();
const volumes = await Promise.all(
  ["a", "b", "c", "d", "e"].map((v) =>
    get(`${API}/contents/${v}.tsv?ref=${commit}`, "application/vnd.github.raw+json"),
  ),
);
const rows = volumes.flatMap((tsv) =>
  tsv
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => line.trimEnd().split("\t") as [string, string, string]),
);
if (rows.length < 3000 || rows.some((r) => r.length !== 3))
  throw new Error("Unexpected dataset shape");

const fixture: OpeningsFixture = {
  source: "https://github.com/lichess-org/chess-openings",
  license: "CC0-1.0",
  commit,
  snapshotDate: today(),
  rows,
};
writeJson(path.join(FIXTURES, "openings.json"), fixture);
