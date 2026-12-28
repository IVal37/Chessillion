"use client";

import Link from "next/link";
import { DemoNote, LoadError } from "@/components/layout/Page";
import { PieceIcon } from "@/components/progression/PieceArt";
import { useApi } from "@/lib/api/useApi";
import type { StatsView } from "@/lib/game/contracts";
import { formatChallengeNumber } from "@/lib/game/daily";
import { PIECE_LABEL } from "@/lib/game/pieces";
import { formatPoints } from "@/lib/game/points";
import { MAX_DISTANCE } from "@/lib/scoring/config";
import { TIERS } from "@/types/content";

export function Statistics() {
  const { data, error, reload } = useApi<{ stats: StatsView | null }>("/api/stats");
  if (error) return <LoadError message={error.message} onRetry={reload} />;
  if (!data)
    return (
      <p role="status" className="text-ink-soft">
        Loading your statistics…
      </p>
    );
  const { stats } = data;
  if (!stats || stats.gamesPlayed === 0) {
    return (
      <>
        <p className="font-serif text-xl">Your first completed challenge will start the record.</p>
        <Link href="/play" className="btn btn-primary mt-6">
          Play today’s challenge
        </Link>
      </>
    );
  }
  const facts: [string, string | number][] = [
    ["Games played", stats.gamesPlayed],
    ["Current streak", stats.currentStreak],
    ["Longest streak", stats.longestStreak],
    ["Average score", formatPoints(stats.averageDistance)],
    ["Personal best", formatPoints(stats.personalBest)],
    ["Total score", formatPoints(stats.totalDistance)],
  ];
  return (
    <>
      <p className="mb-6 text-ink-soft">
        Playing as <strong className="font-semibold text-ink">{stats.displayName}</strong>.{" "}
        <Link href="/auth" className="prose-link">
          Change
        </Link>
      </p>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-7 border-y border-stone py-7 sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-ink-soft">{label}</dt>
            <dd className="font-display text-5xl leading-tight tabular-nums lining-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-12 font-display text-4xl">Pieces</h2>
      <ul className="mt-5 grid grid-cols-6 border-b border-stone">
        {TIERS.map((t) => (
          <li
            key={t}
            className={`flex flex-col items-center pb-4 ${stats.tiers[t] ? "" : "opacity-55"}`}
          >
            <PieceIcon
              piece={t}
              tone={stats.tiers[t] ? "boxwood" : "ivory"}
              className="h-20 sm:h-28"
            />
            <span className="mt-2 text-sm">{PIECE_LABEL[t]}</span>
            <span className="text-xl font-semibold tabular-nums">{stats.tiers[t]}</span>
          </li>
        ))}
      </ul>

      <h2 className="mt-12 font-display text-4xl">Past challenges</h2>
      <ul className="mt-4 divide-y divide-stone border-t border-stone">
        {stats.history.map((g) => (
          <li key={g.date}>
            <Link
              href={`/results?date=${g.date}`}
              className="flex items-center gap-4 py-3 hover:bg-gold/10"
            >
              <span className="flex-1">
                {formatChallengeNumber(g.number)}
                <span className="ml-3 text-ink-soft">
                  {new Date(`${g.date}T00:00:00Z`).toLocaleDateString("en", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    timeZone: "UTC",
                  })}
                </span>
              </span>
              <span className="text-lg font-semibold tabular-nums">
                {formatPoints(g.distance)}
                <span className="font-normal text-ink-soft"> / {formatPoints(MAX_DISTANCE)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {!stats.ranked && (
        <div className="mt-8">
          <DemoNote>These results are saved on this device only.</DemoNote>
        </div>
      )}
    </>
  );
}
