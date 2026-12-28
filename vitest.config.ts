import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname),
      "server-only": path.resolve(import.meta.dirname, "tests/helpers/empty.ts"),
    },
  },
  test: {
    include: ["tests/{unit,integration}/**/*.test.ts"],
    environment: "node",
    hookTimeout: 60_000,
    testTimeout: 20_000,
  },
});
