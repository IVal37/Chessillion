import type { Metadata } from "next";
import { Statistics } from "@/components/game/Statistics";
import { Page } from "@/components/layout/Page";

export const metadata: Metadata = { title: "Statistics" };

export default function StatsPage() {
  return (
    <Page title="Statistics">
      <Statistics />
    </Page>
  );
}
