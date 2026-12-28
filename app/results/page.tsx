import type { Metadata } from "next";
import { Suspense } from "react";
import { Results } from "@/components/game/Results";
import { SiteHeader } from "@/components/layout/SiteHeader";

export const metadata: Metadata = { title: "Your result" };

export default function ResultsPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-8 sm:px-8 sm:pt-12">
        <Suspense>
          <Results />
        </Suspense>
      </main>
    </>
  );
}
