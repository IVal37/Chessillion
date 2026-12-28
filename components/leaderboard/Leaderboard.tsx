"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { DemoNote, LoadError } from "@/components/layout/Page";
import { useApi } from "@/lib/api/useApi";
import type { LeaderboardView } from "@/lib/game/contracts";
import { formatChallengeNumber } from "@/lib/game/daily";
import { formatPoints } from "@/lib/game/points";
import type { DailyRow, OverallRow } from "@/lib/repositories/types";

const TABS = [
  ["daily", "Today"],
  ["overall", "Overall"],
] as const;
type Tab = (typeof TABS)[number][0];

export function Leaderboard() {
  const params = useSearchParams();
  const tab: Tab = params.get("tab") === "overall" ? "overall" : "daily";
  const page = Math.max(1, Number(params.get("page")) || 1);
  return (
    <>
      <nav aria-label="Leaderboards" className="flex gap-8 border-b border-stone text-lg">
        {TABS.map(([id, label]) => (
          <Link
            key={id}
            href={`/leaderboard?tab=${id}`}
            replace
            scroll={false}
            aria-current={tab === id ? "page" : undefined}
            className={`-mb-px border-b-2 py-3 ${tab === id ? "border-accent font-semibold" : "border-transparent text-ink-soft hover:text-ink"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      {tab === "daily" ? <Daily page={page} /> : <Overall page={page} />}
    </>
  );
}

const nameCell = (row: { displayName: string; isYou: boolean }) => (
  <>
    <span className="break-words">{row.displayName}</span>{" "}
    {row.isYou && <span className="ml-1 text-sm font-semibold text-gold-deep">You</span>}
  </>
);

function Daily({ page }: { page: number }) {
  const { data, error, reload } = useApi<LeaderboardView<DailyRow>>(
    `/api/leaderboard/daily?page=${page}`,
  );
  return (
    <Board
      tab="daily"
      data={data}
      error={error}
      reload={reload}
      empty="Nobody has finished today’s challenge yet."
      caption={
        data?.challenge ? `Challenge ${formatChallengeNumber(data.challenge.number)}` : "Today"
      }
      head={["Score"]}
    >
      {data?.rows.map((r, i) => (
        <Row key={i} rank={r.rank} isYou={r.isYou} name={nameCell(r)}>
          <td className="py-3 pr-2 text-right text-lg font-semibold tabular-nums">
            {formatPoints(r.distance)}
          </td>
        </Row>
      ))}
    </Board>
  );
}

function Overall({ page }: { page: number }) {
  const { data, error, reload } = useApi<LeaderboardView<OverallRow>>(
    `/api/leaderboard/overall?page=${page}`,
  );
  return (
    <Board
      tab="overall"
      data={data}
      error={error}
      reload={reload}
      empty="No completed challenges yet."
      caption="Every completed challenge"
      head={["Total", "Games", "Average", "Best"]}
    >
      {data?.rows.map((r, i) => (
        <Row key={i} rank={r.rank} isYou={r.isYou} name={nameCell(r)}>
          <td className="py-3 text-right text-lg font-semibold tabular-nums">
            {formatPoints(r.totalDistance)}
          </td>
          <td className="py-3 pl-3 text-right tabular-nums">{r.games}</td>
          <td className="py-3 pl-3 text-right tabular-nums">{formatPoints(r.average)}</td>
          <td className="py-3 pl-3 text-right tabular-nums">{formatPoints(r.best)}</td>
        </Row>
      ))}
    </Board>
  );
}

function Row({
  rank,
  isYou,
  name,
  children,
}: {
  rank: number;
  isYou: boolean;
  name: ReactNode;
  children: ReactNode;
}) {
  return (
    <tr className={isYou ? "bg-gold/15" : undefined}>
      <td className="w-10 py-3 pl-2 text-ink-soft tabular-nums">{rank}</td>
      <th scope="row" className="py-3 pr-3 text-left font-normal">
        {name}
      </th>
      {children}
    </tr>
  );
}

function Board({
  tab,
  data,
  error,
  reload,
  caption,
  head,
  empty,
  children,
}: {
  tab: Tab;
  data: LeaderboardView<DailyRow> | LeaderboardView<OverallRow> | null;
  error: { message: string } | null;
  reload: () => void;
  caption: string;
  head: string[];
  empty: string;
  children: ReactNode;
}) {
  if (error)
    return (
      <div className="mt-8">
        <LoadError message={error.message} onRetry={reload} />
      </div>
    );
  if (!data)
    return (
      <p role="status" className="mt-8 text-ink-soft">
        Loading the leaderboard…
      </p>
    );
  const link = (page: number) => `/leaderboard?tab=${tab}&page=${page}`;
  return (
    <div className="mt-6">
      {!data.ranked && (
        <div className="mb-6">
          <DemoNote>Only games played on this device appear here.</DemoNote>
        </div>
      )}
      {data.rows.length === 0 ? (
        <div className="py-6">
          <p className="font-serif text-xl">{empty}</p>
          <Link href="/play" className="btn btn-primary mt-5">
            Play today’s challenge
          </Link>
        </div>
      ) : (
        <table className="w-full border-collapse">
          <caption className="pb-3 text-left text-ink-soft">{caption}</caption>
          <thead className="border-b border-stone text-sm text-ink-soft">
            <tr>
              <th scope="col" className="pb-2 pl-2 text-left font-normal">
                <span className="sr-only">Rank</span>
              </th>
              <th scope="col" className="pb-2 text-left font-normal">
                Player
              </th>
              {head.map((h, i) => (
                <th
                  key={h}
                  scope="col"
                  className={`pb-2 text-right font-normal ${i ? "pl-3" : ""}`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone">{children}</tbody>
        </table>
      )}
      {data.pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between">
          {data.page > 1 ? (
            <Link className="btn btn-quiet" href={link(data.page - 1)}>
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-ink-soft">
            Page {data.page} of {data.pages}
          </span>
          {data.page < data.pages ? (
            <Link className="btn btn-quiet" href={link(data.page + 1)}>
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
