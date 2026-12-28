/**
 * Evaluates every legal move of the quality-filtered positions with Stockfish, offline.
 *
 *   STOCKFISH_PATH=/path/to/stockfish npm run content:evaluate
 *
 * STOCKFISH_PATH is a native binary, or a stockfish.js build (a .js file, run through Node):
 *   npm install --no-save stockfish@19.0.2
 *   STOCKFISH_PATH=node_modules/stockfish/bin/stockfish-19-lite-single.js npm run content:evaluate
 *
 * Positions already in the fixture are kept. Options: --depth 16  --jobs 4  --fresh
 */
import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { existsSync } from "node:fs";
import { Chess } from "chess.js";
import { QUALITY_LINES, sansOf } from "../data/authoring/moves";
import { legalMoves, toUci } from "../lib/chess/moves";
import type { EngineScore } from "../types/content";
import { FIXTURES, arg, flag, readJson, writeJson, type EvaluationFixture } from "./lib";

const enginePath = process.env.STOCKFISH_PATH;
if (!enginePath) throw new Error("Set STOCKFISH_PATH to a Stockfish binary or stockfish.js file");
const depth = Number(arg("depth") ?? 16);
const jobs = Number(arg("jobs") ?? Math.min(4, Math.max(1, availableParallelism() - 2)));

async function evaluate(fen: string) {
  const legal = legalMoves(fen).map(toUci);
  const child = enginePath!.endsWith(".js")
    ? spawn(process.execPath, [enginePath!], { stdio: ["pipe", "pipe", "ignore"] })
    : spawn(enginePath!, [], { stdio: ["pipe", "pipe", "ignore"] });
  const send = (command: string) => child.stdin.write(command + "\n");
  const evaluations: Record<string, EngineScore> = {};
  let name = "Stockfish";
  send("uci");
  for await (const line of createInterface({ input: child.stdout })) {
    if (line.startsWith("id name ")) name = line.slice(8);
    if (line === "uciok") {
      send(`setoption name MultiPV value ${legal.length}`);
      send(`position fen ${fen}`);
      send(`go depth ${depth}`);
    }
    // UCI scores are already from the side to move's point of view.
    const info =
      /\bdepth (\d+) .*\bscore (cp|mate) (-?\d+)(?! (?:lower|upper)bound).*? pv (\S+)/.exec(line);
    if (info && Number(info[1]) === depth) {
      const value = Number(info[3]);
      evaluations[info[4]!] =
        info[2] === "cp" ? { cp: value, mate: null } : { cp: null, mate: value };
    }
    if (line.startsWith("bestmove")) break;
  }
  child.kill();
  const missing = legal.filter((uci) => !evaluations[uci]);
  if (missing.length) throw new Error(`${fen}: no evaluation for ${missing.join(", ")}`);
  return {
    name,
    evaluations: Object.fromEntries(legal.toSorted().map((uci) => [uci, evaluations[uci]!])),
  };
}

const file = path.join(FIXTURES, "engine-evaluations.json");
const previous = !flag("fresh") && existsSync(file) ? readJson<EvaluationFixture>(file) : null;
const reusable = new Map(
  previous?.engine.depth === depth
    ? Object.values(previous.positions).map((p) => [p.fen, p] as const)
    : [],
);
const fixture: EvaluationFixture = {
  engine: { name: previous?.engine.name ?? "Stockfish", depth },
  positions: {},
};
const queue = [...QUALITY_LINES];

await Promise.all(
  Array.from({ length: jobs }, async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      const chess = new Chess();
      sansOf(id).forEach((san) => chess.move(san));
      const kept = reusable.get(chess.fen());
      if (kept) {
        fixture.positions[id] = kept;
        continue;
      }
      const result = await evaluate(chess.fen());
      fixture.engine.name = result.name;
      fixture.positions[id] = { fen: chess.fen(), evaluations: result.evaluations };
      console.log(`${id}: ${Object.keys(result.evaluations).length} moves`);
    }
  }),
);
fixture.positions = Object.fromEntries(
  Object.entries(fixture.positions).sort(([a], [b]) => a.localeCompare(b)),
);
writeJson(file, fixture);
