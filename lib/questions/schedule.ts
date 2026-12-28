import bankJson from "@/data/questions/bank.json";
import rotationJson from "@/data/challenges/rotation.json";
import type { Question, Rotation } from "@/types/content";
import { challengeNumber, rotationIndex } from "@/lib/game/daily";
import { validateContent } from "./validate";

let content: { questions: Map<string, Question>; rotation: Rotation } | null = null;

/** The local bank, fully validated once per process before anything is served from it. */
export function localContent() {
  if (!content) {
    const { questions, rotation } = validateContent(bankJson, rotationJson);
    content = { questions: new Map(questions.map((q) => [q.id, q])), rotation };
  }
  return content;
}

/** The deterministic schedule: which bank questions make up a given date's challenge. */
export function scheduledQuestions(date: string): Question[] | null {
  if (challengeNumber(date) < 1) return null;
  const { questions, rotation } = localContent();
  const slot = rotation[rotationIndex(date, rotation.length)]!;
  return slot.questionIds.map((id) => questions.get(id)!);
}
