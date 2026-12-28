/**
 * Counts how often each move was played in our reference positions, using a complete monthly dump
 * of rated games from database.lichess.org (CC0). Because every game is read, a move that never
 * appears really has a frequency of zero, unlike a truncated API response.
 *
 *   npm run content:games                        January 2013 (17 MB, the default snapshot)
 *   npm run content:games -- --month 2013-02
 *   npm run content:games -- --file dump.pgn.zst --month 2013-01
 *
 * Needs Node 22.15+ for built-in zstd support.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { Chess } from "chess.js";
import { REFERENCE_LINES, sansOf } from "../data/authoring/moves";
import { toUci } from "../lib/chess/moves";
import { CACHE, FIXTURES, arg, today, writeJson, type FrequencyFixture } from "./lib";

const month = arg("month") ?? "2013-01";
const url = `https://database.lichess.org/standard/lichess_db_standard_rated_${month}.pgn.zst`;
const file = arg("file") ?? path.join(CACHE, path.basename(url));

if (!existsSync(file)) {
  console.log(`downloading ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} responded ${res.status}`);
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

const dump = readFileSync(file);
const sha256 = createHash("sha256").update(dump).digest("hex");
const sums = await fetch("https://database.lichess.org/standard/sha256sums.txt").then((r) =>
  r.text(),
);
if (!sums.includes(sha256)) throw new Error("Checksum does not match the one Lichess publishes");

/** Lichess dumps are pzstd files: each frame follows a 12-byte skippable frame holding its size. */
function* frames(buffer: Buffer) {
  let offset = 0;
  while (offset < buffer.length) {
    if (buffer.readUInt32LE(offset) !== 0x184d2a50) {
      yield buffer.subarray(offset);
      return;
    }
    const size = buffer.readUInt32LE(offset + 8);
    yield buffer.subarray(offset + 12, offset + 12 + size);
    offset += 12 + size;
  }
}

const maxPly = Math.max(...REFERENCE_LINES.map((l) => sansOf(l).length)) + 1;
const counts = new Map<string, Map<string, number>>(
  REFERENCE_LINES.map((line) => [sansOf(line).join(" "), new Map()]),
);
let games = 0;

function readLine(line: string) {
  if (!line.startsWith("1. ")) return;
  games++;
  const sans = line
    .replace(/\{[^}]*\}/g, "")
    .split(/\s+/)
    .filter((t) => t && !/^\d+\.+$/.test(t) && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t))
    .slice(0, maxPly)
    .map((t) => t.replace(/[?!+#]+$/, ""));
  for (let ply = 0; ply < sans.length; ply++) {
    const next = counts.get(sans.slice(0, ply).join(" "));
    if (next) next.set(sans[ply]!, (next.get(sans[ply]!) ?? 0) + 1);
  }
}

const decoder = new TextDecoder();
let tail = "";
for (const frame of frames(dump)) {
  const lines = (tail + decoder.decode(zlib.zstdDecompressSync(frame), { stream: true })).split(
    "\n",
  );
  tail = lines.pop() ?? "";
  lines.forEach(readLine);
}
readLine(tail);

const positions: FrequencyFixture["positions"] = {};
for (const id of REFERENCE_LINES) {
  const line = sansOf(id);
  const chess = new Chess();
  line.forEach((san) => chess.move(san));
  const played = counts.get(line.join(" "))!;
  const moves = chess
    .moves({ verbose: true })
    .map((m) => ({ uci: toUci(m), san: m.san, count: played.get(m.san.replace(/[+#]$/, "")) ?? 0 }))
    .sort((a, b) => b.count - a.count || a.uci.localeCompare(b.uci));
  const total = moves.reduce((sum, m) => sum + m.count, 0);
  const recorded = [...played.values()].reduce((a, b) => a + b, 0);
  if (total !== recorded) throw new Error(`${id}: ${recorded - total} moves could not be resolved`);
  positions[id] = { line, fen: chess.fen(), total, moves };
  console.log(
    id.padEnd(32),
    String(total).padStart(7),
    moves
      .slice(0, 5)
      .map((m) => `${m.san} ${m.count}`)
      .join("  "),
  );
}

const fixture: FrequencyFixture = {
  dataset: {
    name: `Lichess open database, standard rated games, ${month}`,
    label: `Lichess games, ${new Date(`${month}-01T00:00:00Z`).toLocaleString("en", { month: "long", year: "numeric", timeZone: "UTC" })}`,
    url,
    license: "CC0-1.0",
    filters: {
      variant: "standard",
      rated: "true",
      ratings: "all",
      timeControls: "all",
      match: "exact move order",
    },
    totalGames: games,
    complete: true,
    snapshotDate: today(),
    sha256,
  },
  positions,
};
writeJson(path.join(FIXTURES, "move-frequencies.json"), fixture);
