/**
 * Publishes upcoming challenges to Supabase. Dates that already have a challenge are left alone.
 *   npm run content:publish -- --days 14 [--from 2027-01-01] [--dry-run]
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY from the environment or .env.local.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { addDays, challengeNumber, formatChallengeNumber } from "../lib/game/daily";
import { scheduledQuestions } from "../lib/questions/schedule";
import { SupabaseRepository } from "../lib/repositories/supabase";
import { ROOT, arg, flag, today } from "./lib";

const envFile = path.join(ROOT, ".env.local");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const from = arg("from") ?? today();
const days = Number(arg("days") ?? 14);
if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !Number.isInteger(days) || days < 1 || days > 366)
  throw new Error("Use --from YYYY-MM-DD and --days 1..366");

const plan = Array.from({ length: days }, (_, i) => addDays(from, i)).map((date) => ({
  date,
  questions: scheduledQuestions(date),
}));
if (flag("dry-run")) {
  for (const { date, questions } of plan)
    console.log(
      date,
      formatChallengeNumber(challengeNumber(date)),
      questions?.map((q) => q.id).join(", ") ?? "before launch",
    );
} else {
  const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
  if (!url || !key)
    throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY, or use --dry-run");
  const db = createClient(url, key, { auth: { persistSession: false } });
  const repo = new SupabaseRepository(db);
  const { data, error } = await db
    .from("daily_challenges")
    .select("challenge_date")
    .in(
      "challenge_date",
      plan.map((p) => p.date),
    );
  if (error) throw new Error(error.message);
  const existing = new Set(data.map((row) => row.challenge_date as string));
  for (const { date, questions } of plan) {
    if (!questions) continue;
    if (!existing.has(date)) await repo.publish(date, questions);
    console.log(
      `${date} ${formatChallengeNumber(challengeNumber(date))} ${existing.has(date) ? "already published, unchanged" : "published"}`,
    );
  }
}
