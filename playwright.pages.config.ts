import { defineConfig, devices } from "@playwright/test";

const PORT = 3312;

/** Runs against the GitHub Pages build in out/, served as Pages would serve it. */
export default defineConfig({
  testDir: "tests/pages",
  fullyParallel: true,
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  reporter: [["list"]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${PORT}/Chessillion/`,
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npx tsx scripts/serve-pages.ts ${PORT}`,
    url: `http://localhost:${PORT}/Chessillion/`,
  },
});
