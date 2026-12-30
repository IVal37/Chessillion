import Link from "next/link";
import { NextChallenge } from "@/components/game/Countdown";
import { PlayLink } from "@/components/game/PlayLink";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Wordmark } from "@/components/layout/Wordmark";

export default function Home() {
  const demo = !process.env.NEXT_PUBLIC_SUPABASE_URL;
  return (
    <div className="title-page relative isolate flex min-h-dvh flex-col overflow-hidden text-ivory">
      <SiteHeader home />
      <main className="flex flex-1 flex-col items-center text-center">
        <h1 className="title-name">
          <Wordmark title />
        </h1>
        {/* The castle stands in this gap, and the pawn on its lower edge. */}
        <div className="title-scene" aria-hidden>
          <div className="title-pawn" />
        </div>
        <div className="flex w-full flex-col items-center px-4 pt-4 pb-4">
          <PlayLink />
          <p className="mt-4 text-balance leading-snug sm:text-lg">
            Seven chess questions a day. The rarer your answer, the better your piece.
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-6 text-sm text-ivory/85">
            <NextChallenge />
            <Link href="/auth" className="prose-link py-1">
              {demo ? "Choose a player name" : "Sign in"}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
