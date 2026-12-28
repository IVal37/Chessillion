import { expect, test, type Page } from "@playwright/test";
import {
  answerFor,
  answerText,
  begin,
  DAY_ONE,
  DAY_TWO,
  expectReveal,
  next,
  setServerTime,
  missAll,
} from "./helpers";

test.beforeEach(async ({ context }) => void (await setServerTime(context, DAY_ONE)));

const noOverflow = async (page: Page) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);

test("no page scrolls sideways at 360px", async ({ page }) => {
  for (const path of [
    "/",
    "/how-to-play",
    "/leaderboard",
    "/leaderboard?tab=overall",
    "/stats",
    "/auth",
  ]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await noOverflow(page);
  }
});

test("the game is playable by touch at 360px", async ({ page }) => {
  await begin(page);
  await noOverflow(page);
  await expect(page.getByRole("button", { name: "Submit" })).toBeInViewport();
  await answerText(page, answerFor(0, "king"));
  const top = () => page.getByTestId("run").evaluate((e) => e.getBoundingClientRect().top);
  await expect(page.getByTestId("run")).toBeVisible();
  const before = await top();
  await expectReveal(page, "king");
  expect(await top()).toBe(before);
  await expect(page.getByTestId("progression")).toBeInViewport();
  await expect(next(page)).toBeInViewport();
  await noOverflow(page);
  await next(page).tap();
  await missAll(page, 3);
  await expect(page.getByRole("button", { name: "Submit" })).toBeInViewport();
  await page.getByRole("button", { name: "Chess notation" }).tap();
  await expect(page.getByRole("dialog")).toBeInViewport();
  await noOverflow(page);
  await page.getByRole("button", { name: "Close" }).tap();
  await answerText(page, answerFor(4, "pawn"));
  await expectReveal(page, "pawn");
});

test("a phone keyboard does not hide the answer", async ({ page }) => {
  await begin(page);
  await page.setViewportSize({ width: 360, height: 400 });
  await page.getByLabel("Your answer").focus();
  await expect(page.getByLabel("Your answer")).toBeInViewport();
  await expect(page.getByRole("button", { name: "Submit" })).toBeInViewport();
});

test("a pictured position and its answer box fit one phone screen", async ({ page, context }) => {
  await setServerTime(context, DAY_TWO);
  await begin(page);
  await missAll(page, 4);
  await expect(page.getByTestId("position")).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Submit" })).toBeInViewport({ ratio: 1 });
  await noOverflow(page);
});
