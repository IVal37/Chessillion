/** Checks the committed bank and rotation exactly as the app does. Used in CI: npm run content:validate */
import path from "node:path";
import { validateContent } from "../lib/questions/validate";
import { ROOT, readJson } from "./lib";

const { questions, rotation } = validateContent(
  readJson(path.join(ROOT, "data/questions/bank.json")),
  readJson(path.join(ROOT, "data/challenges/rotation.json")),
);
const measured = questions.filter((q) => q.dataset).length;
console.log(
  `${questions.length} questions (${measured} with measured frequencies, ${questions.length - measured} curated) and ${rotation.length} challenges are valid.`,
);
