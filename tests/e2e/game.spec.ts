import { expect, test } from "@playwright/test";
import {
  advanceServer,
  answerFor,
  answerText,
  begin,
  DAY_ONE,
  DAY_TWO,
  expectReveal,
  field,
  game,
  missAll,
  next,
  setServerTime,
} from "./helpers";

test.beforeEach(async ({ context }) => void (await setServerTime(context, DAY_ONE)));

test("a guest plays a whole challenge and shares the result", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Chessillion" })).toBeVisible();
  await page.getByRole("link", { name: /Start today/ }).click();

  await expect(page.getByTestId("question-number")).toContainText("1");
  await answerText(page, answerFor(0, "queen").toLowerCase());
  await expect(page.getByTestId("reveal")).toContainText(answerFor(0, "queen"));
  await expectReveal(page, "queen");
  // The board has the screen to itself, and so does the next question.
  await expect(field(page)).toHaveCount(0);
  await next(page).click();

  // A wrong answer is marked wrong and can be replaced.
  await expect(field(page)).toBeVisible();
  await expect(page.getByTestId("progression")).toHaveCount(0);
  await answerText(page, "nonsense");
  await expect(page.getByTestId("wrong")).toHaveText("nonsense Incorrect, try again");
  await expect(field(page)).toHaveValue("");
  await expect(field(page)).toBeFocused();
  // The clock is the only way past a question.
  await expect(page.getByRole("button", { name: /skip/i })).toHaveCount(0);
  await advanceServer(context, 38_000);
  await page.reload();
  await expect(page.getByTestId("reveal")).toHaveText("Out of timenonsense", { timeout: 6_000 });
  await expectReveal(page, "miss");
  await next(page).click();

  await answerText(page, answerFor(2, "pawn").toUpperCase());
  await expectReveal(page, "pawn");
  await next(page).click();

  await answerText(page, answerFor(3, "knight"));
  await expectReveal(page, "knight");
  await next(page).click();

  for (const index of [4, 5]) {
    await answerText(page, answerFor(index, "pawn"));
    await expectReveal(page, "pawn");
    await next(page).click();
  }

  // Moves are typed too.
  await expect(page.getByLabel("Your move")).toBeFocused();
  await answerText(page, answerFor(6, "queen"));
  await expectReveal(page, "queen");
  await next(page).click();

  await expect(page).toHaveURL(/\/results/);
  await expect(page.getByTestId("total")).toHaveText("215");
  await expect(page.getByTestId("answer-row")).toHaveCount(7);
  await expect(page.getByTestId("distribution")).toContainText("Estimated");
  await expect(page.getByTestId("percentile")).toHaveText("38%");
  await page.getByRole("button", { name: "Share result" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  const shared = (await page.evaluate(() => navigator.clipboard.readText())).replaceAll(
    "\r\n",
    "\n",
  );
  expect(shared).toBe("Chessillion #001\n215/700\n♛ · \u265F\uFE0E ♞ \u265F\uFE0E \u265F\uFE0E ♛");

  // The day is over: playing again leads back to the same result.
  await page.goto("/play");
  await expect(page).toHaveURL(/\/results/);
  await expect(page.getByTestId("total")).toHaveText("215");
  await page.goto("/");
  await expect(page.getByRole("link", { name: /See today/ })).toBeVisible();
});

test("the pawn walks through the gate before the clock starts", async ({ page }) => {
  let opened = 0;
  page.on("request", (r) => void (r.url().includes("/question/open") && opened++));
  await page.goto("/");
  await page.getByRole("link", { name: /Start today/ }).click();
  await expect(page.locator(".title-walk")).toBeVisible();
  expect(opened).toBe(0);
  // The whole walk is seen, and the question gets its full time.
  await expect(page.getByTestId("timer")).toHaveText("40", { timeout: 10_000 });
  await expect(page.locator(".title-walk")).toHaveCount(0);
  await expect(field(page)).toBeFocused();
});

test("any key cuts the walk short", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Start today/ }).click();
  await expect(page.locator(".title-walk")).toBeVisible();
  const pressed = Date.now();
  await page.keyboard.press("Space");
  await expect(page).toHaveURL(/\/play/);
  expect(Date.now() - pressed).toBeLessThan(1_800);
});

test("reduced motion leaves the walk out", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("link", { name: /Start today/ }).click();
  await expect(page.getByTestId("timer")).toBeVisible();
});

test("refreshing keeps the original deadline, and time runs out on schedule", async ({
  page,
  context,
}) => {
  await begin(page);
  const deadline = async () =>
    (await (await page.request.get("/api/game/session")).json()).session.active?.deadlineAt as
      string | undefined;
  const before = await deadline();
  expect(before).toBeTruthy();
  await advanceServer(context, 10_000);
  await page.reload();
  await expect(game(page)).toHaveAttribute("data-state", "QUESTION_ACTIVE");
  expect(await deadline()).toBe(before);
  expect(Number(await page.getByTestId("timer").textContent())).toBeLessThanOrEqual(30);

  await advanceServer(context, 27_500);
  await page.reload();
  await expect(page.getByTestId("reveal")).toContainText("Out of time", { timeout: 6_000 });
  await expectReveal(page, "miss");
});

test("a question that expired while the page was closed is not offered again", async ({
  page,
  context,
}) => {
  await begin(page);
  await page.goto("/how-to-play");
  await advanceServer(context, 60_000);
  await page.goto("/play");
  // No clock starts by itself: the title screen comes first.
  await expect(page.getByRole("heading", { name: "Chessillion" })).toBeVisible();
  await page.getByRole("link", { name: /Continue today/ }).click();
  await expect(game(page)).toHaveAttribute("data-state", "QUESTION_ACTIVE");
  await expect(page.getByTestId("question-number")).toContainText("2");
});

test("the answer survives a dropped connection without being counted twice", async ({ page }) => {
  await begin(page);
  let calls = 0;
  await page.route("**/api/game/answer", async (route) => {
    // The first response is lost after the server has already processed it.
    if (++calls === 1) {
      await route.fetch();
      return route.abort("connectionreset");
    }
    return route.continue();
  });
  await answerText(page, answerFor(0, "knight"));
  await expectReveal(page, "knight");
  expect(calls).toBe(2);
});

test("double submission scores once", async ({ page }) => {
  await begin(page);
  await page.getByLabel("Your answer").fill(answerFor(0, "pawn"));
  await page.evaluate(() => {
    const form = document.querySelector("form")!;
    form.requestSubmit();
    form.requestSubmit();
  });
  await expectReveal(page, "pawn");
});

test("a second tab catches up instead of scoring again", async ({ page, context }) => {
  await begin(page);
  const other = await context.newPage();
  await other.goto("/play");
  await expect(game(other)).toHaveAttribute("data-state", "QUESTION_ACTIVE");
  await answerText(page, answerFor(0, "pawn"));
  await expectReveal(page, "pawn");
  await answerText(other, answerFor(0, "queen"));
  await expect(other.getByTestId("reveal")).toContainText(answerFor(0, "pawn"));
  await expectReveal(other, "pawn");
});

test("a player can keep guessing until one counts", async ({ page }) => {
  await begin(page);
  for (const guess of ["wrong one", "wrong two"]) {
    await answerText(page, guess);
    await expect(page.getByTestId("wrong")).toHaveText(`${guess} Incorrect, try again`);
  }
  await answerText(page, answerFor(0, "bishop"));
  await expectReveal(page, "bishop");
});

test("a misspelled answer is corrected in the box and counts once confirmed", async ({ page }) => {
  await begin(page);
  const answer = answerFor(0, "bishop");
  const slip = `${answer}${answer.at(-1)}`;
  await answerText(page, slip);
  await expect(page.getByTestId("respelled")).toHaveText("Is this what you meant?");
  await expect(field(page)).toHaveValue(answer);
  await expect(field(page)).toBeFocused();
  await expect(game(page)).toHaveAttribute("data-state", "QUESTION_ACTIVE");

  // Not what the player meant: typing on withdraws the question.
  await field(page).fill("something else");
  await expect(page.getByTestId("respelled")).toHaveCount(0);

  await answerText(page, slip);
  await expect(field(page)).toHaveValue(answer);
  await page.keyboard.press("Enter");
  await expectReveal(page, "bishop");
});

test("an answer still being typed counts when time runs out", async ({ page, context }) => {
  await begin(page);
  await advanceServer(context, 35_000);
  await page.reload();
  // One letter too many, so the spelling help has to work on a last guess as well.
  const answer = answerFor(0, "bishop");
  await field(page).fill(`${answer}${answer.at(-1)}`);
  await expect(page.getByTestId("reveal")).toBeVisible({ timeout: 9_000 });
  await expectReveal(page, "bishop");
  await next(page).click();

  await expect(game(page)).toHaveAttribute("data-state", "QUESTION_ACTIVE");
  await advanceServer(context, 35_000);
  await page.reload();
  await field(page).fill("half an ans");
  await expect(page.getByTestId("reveal")).toHaveText("Out of timehalf an ans", { timeout: 9_000 });
  await expectReveal(page, "miss");
});

test("time runs out after a wrong guess", async ({ page, context }) => {
  await begin(page);
  await answerText(page, "wrong one");
  await expect(page.getByTestId("wrong")).toBeVisible();
  await advanceServer(context, 38_000);
  await page.reload();
  await expect(page.getByTestId("reveal")).toHaveText("Out of timewrong one", { timeout: 6_000 });
  await expectReveal(page, "miss");
});

test("a described position is shown as a picture, and points add up", async ({ page, context }) => {
  await setServerTime(context, DAY_TWO);
  await begin(page);
  await expect(page.getByTestId("position")).toHaveCount(0);
  await missAll(page, 6);
  await expect(page.getByRole("heading")).toHaveText("Name a move for White that gives check.");
  await expect(
    page.getByRole("img", { name: /^White has a king on g1, a rook on e2/ }),
  ).toBeVisible();
  await answerText(page, "rook to e8");
  await expect(page.getByTestId("position")).toHaveCount(0);
  await expect(page.getByTestId("score")).toHaveText("0");
  await expectReveal(page, "pawn");
  await expect(page.getByTestId("score")).toHaveText("10");
});

test("text that is not a move does not use up the attempt", async ({ page }) => {
  await begin(page);
  await missAll(page, 6);
  await answerText(page, "no idea");
  await expect(page.getByRole("alert").filter({ hasText: "not a chess move" })).toBeVisible();
  await answerText(page, answerFor(6, "pawn"));
  await expectReveal(page, "pawn");
});

test("notation help opens during a question and hands the keyboard back", async ({ page }) => {
  await begin(page);
  await field(page).fill("half an ans");
  await page.getByRole("button", { name: "Chess notation" }).click();
  const help = page.getByRole("dialog", { name: "Chess notation" });
  await expect(help).toContainText("Knight to f3");
  await expect(help.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(help).toBeHidden();
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue("half an ans");
});

test("the keyboard alone is enough to play", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Start today/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Your answer")).toBeFocused();
  await page.keyboard.type("Capablanca");
  await page.keyboard.press("Enter");
  await expect(next(page)).toBeFocused({ timeout: 10_000 });
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("question-number")).toContainText("2");
});

test("reduced motion reaches the same result", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await begin(page);
  await answerText(page, answerFor(0, "king"));
  await expectReveal(page, "king");
});

test("a player can report an answer, rename themselves and see their statistics", async ({
  page,
}) => {
  await begin(page);
  await answerText(page, "Someone Else");
  await expect(page.getByTestId("wrong")).toBeVisible();
  await missAll(page, 7);
  await page.getByRole("button", { name: "This should have counted" }).click();
  await page.getByLabel(/Why should it count/).fill("They were a real player");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("We will review it")).toBeVisible();

  await page.goto("/auth");
  await page.getByLabel("Shown on leaderboards").fill("Morphy Fan");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.goto("/leaderboard");
  await expect(page.getByRole("row", { name: /Morphy Fan You/ })).toBeVisible();
  await expect(page.getByText("Only games played on this device")).toBeVisible();
  await page.getByRole("link", { name: "Overall" }).click();
  await expect(page.getByRole("columnheader", { name: "Average" })).toBeVisible();
  await page.goto("/stats");
  await expect(page.getByText("Morphy Fan")).toBeVisible();
  await page.getByRole("link", { name: /#001/ }).click();
  await expect(page.getByTestId("answer-row")).toHaveCount(7);
});

test("a lost connection can be resumed", async ({ page }) => {
  await page.route("**/api/game/question/open", (route) =>
    route.fulfill({
      status: 409,
      json: { error: { code: "WRONG_QUESTION", message: "Out of step." } },
    }),
  );
  // Opened directly, the game leads to the title screen and starts nothing.
  await page.goto("/play");
  await page.getByRole("link", { name: /Start today/ }).click();
  await expect(page.getByRole("heading", { name: "The game paused" })).toBeVisible();
  await page.unroute("**/api/game/question/open");
  await page.getByRole("button", { name: "Reconnect" }).click();
  await expect(page.getByLabel("Your answer")).toBeVisible();
});
