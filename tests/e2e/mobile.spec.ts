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
  await missAll(page, 5);
  await expect(page.getByRole("button", { name: "Submit" })).toBeInViewport();
  await page.getByRole("button", { name: "Chess notation" }).tap();
  await expect(page.getByRole("dialog")).toBeInViewport();
  await noOverflow(page);
  await page.getByRole("button", { name: "Close" }).tap();
  await answerText(page, answerFor(6, "pawn"));
  await expectReveal(page, "pawn");
});

/** The longest questions there are, without and with a position. */
const LONGEST =
  "Name a female chess player from Russia, Ukraine, Georgia or anywhere in Eastern Europe.";
const LONGEST_WITH_BOARD = "Name an empty square that neither the rook nor the bishop can move to.";

/** Everything the player needs lies in the part of the page that starts at top. */
async function expectAllSeen(page: Page, prompt: string, top: number, height: number) {
  const question = page.locator("#prompt");
  await question.evaluate((e, text) => void (e.textContent = text), prompt);
  const position = page.getByTestId("position");
  const needed = [
    page.getByTestId("timer"),
    question,
    page.getByLabel(/^Your/),
    page.getByRole("button", { name: "Submit" }),
    ...((await position.count()) ? [position] : []),
  ];
  for (const part of needed)
    await expect(async () => {
      const box = (await part.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(top);
      expect(box.y + box.height).toBeLessThanOrEqual(top + height);
    }, String(part)).toPass({ timeout: 3_000 });
  await noOverflow(page);
}

test("the clock, question and answer stay in view when the keyboard shrinks the page", async ({
  page,
  context,
}) => {
  await setServerTime(context, DAY_TWO);
  await begin(page);
  await page.setViewportSize({ width: 360, height: 320 });
  await expectAllSeen(page, LONGEST, 0, 320);
  await page.setViewportSize({ width: 360, height: 740 });
  await missAll(page, 6);
  await page.setViewportSize({ width: 360, height: 320 });
  await expectAllSeen(page, LONGEST_WITH_BOARD, 0, 320);
});

test("the clock, question and answer stay in view when the keyboard covers the page", async ({
  page,
  context,
}) => {
  // An iPhone does not make the page smaller. It shows a part of it, further down.
  await page.addInitScript(() => {
    const view = window.visualViewport!;
    let covered = false;
    Object.defineProperty(view, "height", {
      get: () => (covered ? 300 : document.documentElement.clientHeight),
    });
    Object.defineProperty(view, "offsetTop", { get: () => (covered ? 210 : 0) });
    window.addEventListener("test-keyboard", () => {
      covered = !covered;
      view.dispatchEvent(new Event("resize"));
    });
  });
  const toggleKeyboard = () =>
    page.evaluate(() => void window.dispatchEvent(new Event("test-keyboard")));
  await setServerTime(context, DAY_TWO);
  await begin(page);
  await toggleKeyboard();
  await expectAllSeen(page, LONGEST, 210, 300);
  await toggleKeyboard();
  await expect(page.getByRole("link", { name: "Chessillion, home" })).toBeInViewport();
  await missAll(page, 6);
  await toggleKeyboard();
  await expectAllSeen(page, LONGEST_WITH_BOARD, 210, 300);
});

test("the keyboard stays open after an incorrect answer", async ({ page }) => {
  await begin(page);
  const box = page.getByLabel("Your answer");
  await box.tap();
  // A phone closes its keyboard when the box loses the focus or can no longer be edited.
  await box.evaluate((input: HTMLInputElement) => {
    const closed = () => void (document.title = "keyboard closed");
    input.addEventListener("blur", closed);
    new MutationObserver(closed).observe(input, { attributeFilter: ["readonly", "disabled"] });
  });
  const submit = page.getByRole("button", { name: "Submit" });
  await page.keyboard.type("not an answer");
  await submit.tap();
  await expect(page.getByTestId("wrong")).toBeVisible();
  await expect(box).toHaveValue("");
  // The button is off while the box is empty. Tapping it anyway changes nothing.
  await submit.tap({ force: true });
  await page.keyboard.type("still not an answer");
  await page.keyboard.press("Enter");
  await expect(box).toHaveValue("");
  await expect(page.getByTestId("wrong")).toContainText("still not an answer");
  await expect(box).toBeFocused();
  expect(await page.title()).not.toBe("keyboard closed");
});

test("a pictured position and its answer box fit one phone screen", async ({ page, context }) => {
  await setServerTime(context, DAY_TWO);
  await begin(page);
  await missAll(page, 6);
  await expect(page.getByTestId("position")).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Submit" })).toBeInViewport({ ratio: 1 });
  await noOverflow(page);
});
