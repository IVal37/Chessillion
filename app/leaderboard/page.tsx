import type { Metadata } from "next";
import { Suspense } from "react";
import { Page } from "@/components/layout/Page";
import { Leaderboard } from "@/components/leaderboard/Leaderboard";

export const metadata: Metadata = { title: "Leaderboard" };

export default function LeaderboardPage() {
  return (
    <Page title="Leaderboard">
      <Suspense>
        <Leaderboard />
      </Suspense>
    </Page>
  );
}
