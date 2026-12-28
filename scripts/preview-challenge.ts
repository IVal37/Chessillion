/** Prints a day's challenge with its answer key: npm run content:preview -- --date 2027-01-01 [--full] */
import { formatChallengeNumber, challengeNumber } from "../lib/game/daily";
import { scheduledQuestions } from "../lib/questions/schedule";
import { TIERS } from "../types/content";
import { arg, flag, today } from "./lib";

const date = arg("date") ?? today();
const questions = scheduledQuestions(date);
if (!questions) throw new Error(`${date} is before the first challenge`);

console.log(`${formatChallengeNumber(challengeNumber(date))}, ${date}`);
for (const [i, q] of questions.entries()) {
  console.log(`\n${i + 1}. ${q.prompt}  [${q.id}, difficulty ${q.difficulty}]`);
  if (q.kind === "move") console.log(`   ${q.fen}  ${q.validation.mode}`);
  for (const tier of TIERS) {
    const names = q.answers
      .filter((a) => a.tier === tier)
      .map((a) =>
        a.frequency === null ? a.canonical : `${a.canonical} ${(a.frequency * 100).toFixed(1)}%`,
      );
    const shown = flag("full") ? names : names.slice(0, 8);
    if (names.length)
      console.log(
        `   ${tier.padEnd(9)} ${shown.join(", ")}${shown.length < names.length ? ` and ${names.length - shown.length} more` : ""}`,
      );
  }
}
