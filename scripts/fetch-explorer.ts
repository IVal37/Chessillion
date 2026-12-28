/**
 * Snapshots move statistics from the Lichess Opening Explorer for the reference positions, in the
 * same format as content:games. The Explorer requires a free personal API token (no scopes).
 *
 *   LICHESS_TOKEN=lip_... npm run content:explorer -- --ratings 1600,1800,2000 --speeds blitz,rapid
 *
 * It writes move-frequencies.explorer.json for review and never overwrites the active snapshot.
 */
import path from "node:path";
import { Chess } from "chess.js";
import { z } from "zod";
import { REFERENCE_LINES, sansOf } from "../data/authoring/moves";
import { toUci } from "../lib/chess/moves";
import { MIN_REFERENCE_GAMES } from "../lib/scoring/config";
import { FIXTURES, arg, today, writeJson, type FrequencyFixture } from "./lib";

const token = process.env.LICHESS_TOKEN;
if (!token)
  throw new Error("Set LICHESS_TOKEN. Create one at https://lichess.org/account/oauth/token");
const ENDPOINT = "https://explorer.lichess.ovh/lichess";
const filters = {
  ratings: arg("ratings") ?? "1600,1800,2000,2200",
  speeds: arg("speeds") ?? "blitz,rapid,classical",
};

const responseSchema = z.object({
  white: z.number(),
  draws: z.number(),
  black: z.number(),
  moves: z.array(
    z.object({ san: z.string(), white: z.number(), draws: z.number(), black: z.number() }),
  ),
});

const positions: FrequencyFixture["positions"] = {};
let totalGames = 0;
let complete = true;

for (const id of REFERENCE_LINES) {
  const line = sansOf(id);
  const chess = new Chess();
  line.forEach((san) => chess.move(san));
  const legal = chess.moves({ verbose: true });
  const query = new URLSearchParams({
    variant: "standard",
    fen: chess.fen(),
    moves: String(legal.length),
    topGames: "0",
    recentGames: "0",
    ...filters,
  });
  const res = await fetch(`${ENDPOINT}?${query}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Explorer responded ${res.status} for ${id}`);
  const data = responseSchema.parse(await res.json());

  const played = new Map(data.moves.map((m) => [m.san, m.white + m.draws + m.black]));
  const total = [...played.values()].reduce((a, b) => a + b, 0);
  // Games that end in this position have no next move, so allow a sliver of difference. Anything
  // more means the move list was cut short, and a missing move is then unknown rather than rare.
  const reached = data.white + data.draws + data.black;
  const covered = reached === 0 ? 0 : total / reached;
  const isComplete = data.moves.length < legal.length ? covered > 0.995 : true;
  complete &&= isComplete;
  totalGames = Math.max(totalGames, reached);
  positions[id] = {
    line,
    fen: chess.fen(),
    total,
    moves: legal
      .map((m) => ({ uci: toUci(m), san: m.san, count: played.get(m.san) ?? 0 }))
      .sort((a, b) => b.count - a.count || a.uci.localeCompare(b.uci)),
  };
  console.log(
    `${id}: ${total} games${total < MIN_REFERENCE_GAMES ? " (below the minimum sample)" : ""}${isComplete ? "" : " (truncated)"}`,
  );
  await new Promise((resolve) => setTimeout(resolve, 1000));
}

const fixture: FrequencyFixture = {
  dataset: {
    name: "Lichess Opening Explorer",
    label: `Lichess games, ${today().slice(0, 4)}`,
    url: ENDPOINT,
    license: "CC0-1.0",
    filters: { variant: "standard", match: "position", ...filters },
    totalGames,
    complete,
    snapshotDate: today(),
  },
  positions,
};
writeJson(path.join(FIXTURES, "move-frequencies.explorer.json"), fixture);
if (!complete)
  console.warn("Some move lists were truncated. content:build will refuse this snapshot.");
