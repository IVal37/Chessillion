import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import {
  answerFor,
  answerText,
  begin,
  DAY_ONE,
  expectReveal,
  setServerTime,
  missAll,
} from "./helpers";

test.beforeEach(async ({ context }) => void (await setServerTime(context, DAY_ONE)));

const audit = async (page: import("@playwright/test").Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
  ).toEqual([]);
};

for (const path of ["/", "/how-to-play", "/leaderboard", "/stats", "/auth", "/nowhere"]) {
  test(`${path} passes an automated WCAG AA audit in both themes`, async ({ page }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ reducedMotion: "reduce", colorScheme });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
      await audit(page);
    }
  });
}

for (const colorScheme of ["light", "dark"] as const)
  test(`the game itself passes an automated WCAG AA audit in the ${colorScheme} theme`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme });
    await begin(page);
    await audit(page);
    await page.getByRole("button", { name: "Chess notation" }).click();
    await audit(page);
    await page.keyboard.press("Escape");
    await answerText(page, "nonsense");
    await expect(page.getByTestId("wrong")).toBeVisible();
    await audit(page);
    await answerText(page, answerFor(0, "bishop"));
    await expectReveal(page, "bishop");
    await audit(page);
    await page.getByRole("button", { name: "Next question" }).click();
    await missAll(page, 5);
    await expect(page.getByLabel("Your move")).toBeVisible();
    await audit(page);
    await missAll(page, 1);
    await expect(page.getByTestId("total")).toBeVisible();
    await audit(page);
  });

test("the sound preference persists", async ({ page }) => {
  await page.goto("/");
  const sound = page.getByRole("button", { name: "Sound" });
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await sound.click();
  await page.reload();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
});

test("the theme follows the system until the player chooses", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Dark mode" });
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});

test.describe("in Los Angeles", () => {
  test.use({ timezoneId: "America/Los_Angeles" });
  test("the day and the countdown follow the player's own midnight", async ({ page, context }) => {
    // The walk through the gate would last past midnight.
    await page.emulateMedia({ reducedMotion: "reduce" });
    // 11:59:58 in the evening there, already the next morning in UTC.
    await page.clock.install({ time: new Date("2026-12-29T07:59:58Z") });
    await setServerTime(context, "2026-12-29T07:59:58Z");
    await page.goto("/");
    await page.clock.runFor(1_000);
    await expect(page.getByText("#002, next in 00:00:01")).toBeVisible();
    await begin(page);
    const read = async () => (await (await page.request.get("/api/game/session")).json()).session;
    expect((await read()).challenge.date).toBe("2026-12-28");
    await page.goto("/");
    await page.clock.runFor(3_000);
    await expect(page.getByText("#003, next in 23:59:")).toBeVisible();
  });
});

test("the API rejects malformed, cross-site and anonymous requests, and keeps answers private", async ({
  page,
  request,
}) => {
  await begin(page);
  const { session } = await (await page.request.get("/api/game/session")).json();
  expect(JSON.stringify(session)).not.toMatch(/aliases|"answers"|tier"|Capablanca|"fen"/);
  const body = {
    sessionId: session.id,
    index: 0,
    idempotencyKey: crypto.randomUUID(),
    answer: answerFor(0, "bishop"),
  };

  expect(
    (await page.request.post("/api/game/answer", { data: { ...body, index: 9 } })).status(),
  ).toBe(400);
  expect(
    (
      await page.request.post("/api/game/answer", {
        data: body,
        headers: { Origin: "https://evil.example" },
      })
    ).status(),
  ).toBe(403);
  expect((await page.request.post("/api/game/timeout", { data: body })).status()).toBe(409);
  expect((await request.post("/api/game/answer", { data: body })).status()).toBe(401);

  // Scores, tiers and times supplied by a client are ignored.
  const forged = await page.request.post("/api/game/answer", {
    data: { ...body, distance: 25, tier: "queen", isCorrect: true },
  });
  expect(await forged.json()).toMatchObject({
    attempt: { tier: "bishop", distance: 30 },
    session: { totalDistance: 30 },
  });
  expect(forged.headers()["cache-control"]).toContain("no-store");
});
