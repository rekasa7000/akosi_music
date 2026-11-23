import { defineConfig, devices } from "@playwright/test";

// Points at a deployed environment by default (E2E_BASE_URL) so this
// can be run against production before a launch, not just locally.
// Falls back to a local `next dev` server when no BASE_URL is given —
// Playwright then starts it itself.
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const usingLocalServer = !process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // The tap-landing page is mobile-only by design (desktop viewports
    // see a "open on your phone" block) — a real fan always hits this
    // on a phone, so the test emulates one instead of a desktop browser.
    ...devices["iPhone 13"],
  },
  projects: [{ name: "mobile-chrome", use: { ...devices["iPhone 13"] } }],
  webServer: usingLocalServer
    ? {
        command: "pnpm dev",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      }
    : undefined,
});
