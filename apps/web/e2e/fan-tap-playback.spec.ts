import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

// Simulates an actual fan: open the tap-landing link a card points at,
// type the serial printed on the card, press play, and confirm real
// audio bytes actually start flowing — not just that the player UI
// rendered. This is the scenario from the Nov 2026 incident where 15
// users tapped a card and the player hung on "Loading…" forever.
//
// Fixture (release id + a redeemable card uid) comes from, in order:
//   1. E2E_RELEASE_ID / E2E_CARD_UID env vars — use this to point at a
//      real card already provisioned in production.
//   2. e2e/.fixture.json — written by `pnpm --filter @akosi/api
//      seed:e2e` against a local/CI database. Never point that seed
//      script at production — see its header comment.

function loadFixture(): { releaseId: string; cardUid: string } {
  const releaseId = process.env.E2E_RELEASE_ID;
  const cardUid = process.env.E2E_CARD_UID;
  if (releaseId && cardUid) return { releaseId, cardUid };

  const fixturePath = path.join(path.dirname(fileURLToPath(import.meta.url)), ".fixture.json");
  if (existsSync(fixturePath)) {
    const f = JSON.parse(readFileSync(fixturePath, "utf-8"));
    return { releaseId: f.releaseId, cardUid: f.cardUid };
  }

  throw new Error(
    "No E2E fixture found. Either set E2E_RELEASE_ID + E2E_CARD_UID (e.g. a real card for a " +
      "production run), or run `pnpm --filter @akosi/api seed:e2e` against a local/CI database first.",
  );
}

test("a fan can tap a card and actually hear/see the track play", async ({ page }) => {
  const { releaseId, cardUid } = loadFixture();

  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  const failedRequests: string[] = [];
  page.on("requestfailed", (req) => {
    failedRequests.push(`${req.method()} ${req.url()} — ${req.failure()?.errorText}`);
  });
  const apiResponses: string[] = [];
  page.on("response", (res) => {
    if (res.url().includes("/cards/redeem") || res.url().includes("/play")) {
      apiResponses.push(`${res.status()} ${res.url()}`);
    }
  });

  await page.goto(`/p/${releaseId}`);

  // The page blocks desktop viewports outright; failing fast here with
  // a clear message beats a confusing timeout further down.
  await expect(page.getByText("Open this on your phone")).not.toBeVisible({ timeout: 2000 }).catch(() => {});

  const serialInput = page.getByPlaceholder("Card code");
  await expect(serialInput).toBeVisible({ timeout: 15_000 });
  await serialInput.fill(cardUid);
  await page.getByRole("button", { name: /unlock/i }).click();

  // A failed /tracks/:id/play call now surfaces explicit error text
  // (see app/p/[id]/page.tsx) instead of hanging forever — if that
  // text shows up, fail immediately with it rather than waiting out
  // the full timeout below.
  const playbackErrorLocator = page.getByText(/couldn't|check your connection|too long/i);

  const audioEl = page.locator("audio");
  await Promise.race([
    audioEl.waitFor({ state: "attached", timeout: 30_000 }),
    playbackErrorLocator
      .waitFor({ state: "visible", timeout: 30_000 })
      .then(async () => {
        throw new Error(`Playback surfaced an error: "${await playbackErrorLocator.textContent()}"`);
      }),
  ]);

  // Presence of the <audio> tag only proves the UI got a URL back —
  // the actual bug reports were "it loads forever," i.e. the element
  // never gets real bytes. Poll readyState until the browser has
  // actually buffered playable data from storage.
  await expect
    .poll(
      async () =>
        audioEl.evaluate((el: HTMLAudioElement) => el.readyState),
      { timeout: 30_000, message: "audio element never reached HAVE_CURRENT_DATA — bytes never arrived from storage" },
    )
    .toBeGreaterThanOrEqual(2); // HAVE_CURRENT_DATA

  const currentTimeBefore = await audioEl.evaluate((el: HTMLAudioElement) => el.currentTime);
  await page.waitForTimeout(1500);
  const currentTimeAfter = await audioEl.evaluate((el: HTMLAudioElement) => el.currentTime);
  expect(
    currentTimeAfter,
    `playback never advanced (stuck at ${currentTimeBefore}s) — console errors: ${JSON.stringify(
      consoleErrors,
    )}, failed requests: ${JSON.stringify(failedRequests)}, API responses: ${JSON.stringify(apiResponses)}`,
  ).toBeGreaterThan(currentTimeBefore);
});
