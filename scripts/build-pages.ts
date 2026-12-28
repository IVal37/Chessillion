/**
 * Builds the version for GitHub Pages into out/.
 *
 *   npm run build:pages
 *
 * The questions are written after Next has finished, straight into out/. They must never pass
 * through public/, or an ordinary server build would start serving the answers too.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, renameSync, rmdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { localContent } from "../lib/questions/schedule";

const { questions, rotation } = localContent();
const root = path.resolve(import.meta.dirname, "..");
const { status } = spawnSync(
  process.execPath,
  [path.join(root, "node_modules/next/dist/bin/next"), "build"],
  {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_PUBLIC_STATIC: "1",
      NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH ?? "/Chessillion",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
    },
  },
);
if (status !== 0) process.exit(status ?? 1);

const out = path.join(root, "out");
if (process.platform === "win32") {
  // On Windows, Next 16.5 writes __next.play/__PAGE__.txt where its own pages ask for
  // __next.play.__PAGE__.txt. Deepest folders first, so that each one is empty when removed.
  const folders = readdirSync(out, { recursive: true, encoding: "utf8" })
    .filter((name) => path.basename(name).startsWith("__next.") && !name.endsWith(".txt"))
    .sort((a, b) => b.length - a.length);
  for (const name of folders) {
    const folder = path.join(out, name);
    for (const file of readdirSync(folder))
      renameSync(path.join(folder, file), `${folder}.${file}`);
    rmdirSync(folder);
  }
}

const days = path.join(out, "days");
mkdirSync(days, { recursive: true });
rotation.forEach((day, slot) =>
  writeFileSync(
    path.join(days, `${slot}.json`),
    JSON.stringify(day.questionIds.map((id) => questions.get(id))),
  ),
);
console.log(`Wrote ${rotation.length} days to out/days.`);
