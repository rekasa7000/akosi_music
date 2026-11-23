import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Mirrors tsconfig.json's "@/*": ["./*"] path alias — Vitest
    // doesn't read tsconfig paths on its own.
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    // e2e/ holds Playwright specs (a different test() than vitest's),
    // run via `pnpm test:e2e`, not this unit/component runner.
    exclude: ["**/node_modules/**", "e2e/**"],
  },
});
