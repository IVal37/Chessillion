import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, type BrowserContext, type Page } from "@playwright/test";
import type { Question, Rotation, Tier } from "@/types/content";

const data = (file: string) =>
  JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../../data", file), "utf8"));
const bank = new Map(
  (data("questions/bank.json").questions as Question[]).map((q) => [q.id, q] as const),
);
const rotation = data("challenges/rotation.json") as Rotation;

export const DAY_ONE = "2026-12-27T12:00:00Z";
/** Its last question sets up a position: a rook on e2, a bishop on f6 and a knight on c5. */
export const DAY_TWO = "2026-12-28T12:00:00Z";
/** The first day's questions, in order. The last is always a move. */
const today = rotation[0]!.questionIds.map((id) => bank.get(id)!);

/** An accepted answer to one of the first day's questions, worth the given piece. */
export const answerFor = (index: number, tier: Tier): string =>
  today[index]!.answers.find((a) => a.tier === tier)!.canonical;

/** Shifts the server's clock for this browser only. The app reads it only when CHESSILLION_E2E=1. */
export async function setServerTime(context: BrowserContext, iso: string, plusMs = 0) {
  const offset = Date.parse(iso) + plusMs - Date.now();
  await context.addCookies([
    { name: "chessillion_test_clock", value: String(offset), url: "http://localhost:3210" },
  ]);
  return offset;
}

export async function advanceServer(context: BrowserContext, ms: number) {
  const cookie = (await context.cookies()).find((c) => c.name === "chessillion_test_clock");
  await context.addCookies([
    {
      name: "chessillion_test_clock",
      value: String(Number(cookie!.value) + ms),
      url: "http://localhost:3210",
    },
  ]);
}

export const game = (page: Page) => page.getByTestId("game");
const WORTH = {
  miss: "",
  pawn: "+10",
  knight: "+15",
  bishop: "+30",
  rook: "+60",
  queen: "+85",
  king: "+100",
};
export type Verdict = keyof typeof WORTH;
/** The one place answers are typed, whatever the question. */
export const field = (page: Page) => page.getByLabel(/^Your (answer|move)$/);
export const next = (page: Page) =>
  page.getByRole("button", { name: /Next question|See your results/ });

export async function begin(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: /Start today/ }).click();
  // The pawn walks through the gate first.
  await expect(game(page)).toHaveAttribute("data-state", "QUESTION_ACTIVE", { timeout: 10_000 });
}

export async function answerText(page: Page, answer: string) {
  await field(page).fill(answer);
  await page.getByRole("button", { name: "Submit" }).click();
}

/** Expects a verdict on the page and on the board, then waits for the animation to finish. */
export async function expectReveal(page: Page, verdict: Verdict) {
  await expect(page.getByTestId("reveal")).toHaveAttribute("data-tier", verdict);
  await expect(page.getByTestId("points")).toHaveText(WORTH[verdict]);
  await expect(next(page)).toBeEnabled({ timeout: 10_000 });
  await expect(page.getByTestId("progression")).toHaveAttribute(
    "data-piece",
    verdict === "miss" ? "none" : verdict,
  );
}

/** Lets questions run out while the page is away, then opens the next one, if there is one. */
export async function missAll(page: Page, questions: number) {
  for (let i = 0; i < questions; i++) {
    await expect(game(page)).toHaveAttribute("data-state", "QUESTION_ACTIVE");
    await advanceServer(page.context(), 60_000);
    await page.reload();
    const resume = page.getByRole("link", { name: /Continue today/ });
    await expect(resume.or(page.getByTestId("total"))).toBeVisible();
    if (await resume.isVisible()) await resume.click();
  }
}
