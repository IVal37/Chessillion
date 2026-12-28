// VS Code on Windows opens terminals in "c:\..." while Node resolves modules to "C:\...". Vitest
// then loads itself twice and every suite fails. Starting it from the canonical path avoids that.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import path from "node:path";

const root = realpathSync.native(path.resolve(import.meta.dirname, ".."));
const cli = path.join(root, "node_modules/vitest/vitest.mjs");
const { status } = spawnSync(process.execPath, [cli, "run", ...process.argv.slice(2)], {
  cwd: root,
  stdio: "inherit",
});
process.exit(status ?? 1);
