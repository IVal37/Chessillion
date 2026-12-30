import { expect, test, type Page } from "@playwright/test";
import type { Tier } from "@/types/content";
import { answerFor, answerText, expectReveal, field, game, next } from "../e2e/helpers";

test.use({ timezoneId: "America/Los_Angeles" });

/** Every file the page asked for and did not get. */
const watch = (page: Page) => {
  const missing: string[] = [];
  page.on("response", (r) => {
    if (r.status() >= 400) missing.push(r.url());
  });
  page.on("pageerror", (e) => missing.push(e.message));
  return missing;
};

test("a whole day is played, saved and shown without a server", async ({ page }) => {
  // Noon on the first day in Los Angeles.
  await page.clock.install({ time: new Date("2026-12-27T20:00:00Z") });
  const missing = watch(page);
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));

  await page.goto("./");
  await expect(page.getByText(/#001, next in 1[12]:/)).toBeVisible();
  await page.getByRole("link", { name: "Start today’s challenge" }).click();
  await expect(page).toHaveURL(/\/Chessillion\/play/);
  await expect(game(page)).toHaveAttribute("data-state", "QUESTION_ACTIVE");

  await answerText(page, "definitely not an answer");
  await expect(page.getByText("Try again")).toBeVisible();
  await page.reload();
  await expect(field(page)).toBeVisible();

  const tiers: Tier[] = ["pawn", "knight", "bishop", "pawn", "pawn", "pawn", "queen"];
  for (const [index, tier] of tiers.entries()) {
    if (index === 1) {
      // Typed but never sent. It counts when the clock runs out.
      await field(page).fill(answerFor(index, tier));
      await page.clock.runFor(40_500);
    } else await answerText(page, answerFor(index, tier));
    await expectReveal(page, tier);
    await next(page).click();
  }
  await expect(page).toHaveURL(/\/Chessillion\/results/);
  await expect(page.getByTestId("total")).toHaveText("170");
  await expect(page.getByTestId("distribution")).toContainText("Estimated");

  await page.goto("./");
  await expect(page.getByRole("link", { name: "See today’s result" })).toBeVisible();
  await page.goto("stats/");
  await expect(page.getByRole("link", { name: /#001/ })).toBeVisible();

  // Midnight arrives while the home page is open.
  await page.goto("./");
  await expect(page.getByRole("link", { name: "See today’s result" })).toBeVisible();
  await page.clock.fastForward("12:00:00");
  await expect(page.getByText(/#002, next in 23:/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Start today’s challenge" })).toBeVisible();

  expect(missing).toEqual([]);
  expect(requests.filter((url) => url.includes("/api/"))).toEqual([]);
  expect(new Set(requests.filter((url) => url.includes("/days/"))).size).toBeLessThanOrEqual(2);
});

test("every page opens from its own address", async ({ page }) => {
  const missing = watch(page);
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Chessillion" })).toBeVisible();
  // The game's own address leads back to the title screen.
  await page.goto("play");
  await expect(page.getByRole("link", { name: "Start today’s challenge" })).toBeVisible();
  for (const path of ["how-to-play", "leaderboard", "stats", "auth", "results"]) {
    await page.goto(path);
    await expect(page.getByRole("link", { name: "Chessillion, home" }).first()).toBeVisible();
  }
  expect(missing).toEqual([]);
  expect((await page.goto("nowhere"))!.status()).toBe(404);
});

test("the start button works on a page that was opened before the site was updated", async ({
  page,
}) => {
  const documents: string[] = [];
  page.on("request", (r) => {
    if (r.isNavigationRequest()) documents.push(new URL(r.url()).pathname);
  });
  // Next compares builds, and loads the whole page when they differ.
  await page.route(/\/play\/.*\.txt/, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/"b":"[^"]+"/g, '"b":"another-build"');
    await route.fulfill({ response, body });
  });
  await page.goto("./");
  await page.getByRole("link", { name: "Start today’s challenge" }).click();
  await expect(game(page)).toHaveAttribute("data-state", "QUESTION_ACTIVE", { timeout: 10_000 });
  expect(documents).toEqual(["/Chessillion/", "/Chessillion/play/"]);
});

test("the game's address leads to the title screen, also right after a press was used", async ({
  page,
}) => {
  await page.goto("./play/");
  await expect(page.getByRole("link", { name: "Start today’s challenge" })).toBeVisible();
  await page.getByRole("link", { name: "Start today’s challenge" }).click();
  await expect(game(page)).toHaveAttribute("data-state", "QUESTION_ACTIVE", { timeout: 10_000 });
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
});
