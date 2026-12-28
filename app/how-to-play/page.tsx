import type { Metadata } from "next";
import Link from "next/link";
import { NotationGuide } from "@/components/layout/NotationGuide";
import { Page } from "@/components/layout/Page";
import { PieceIcon } from "@/components/progression/PieceArt";
import { PIECE_LABEL } from "@/lib/game/pieces";
import { formatPoints } from "@/lib/game/points";
import { QUESTION_SECONDS, SCORING_CONFIGS } from "@/lib/scoring/config";
import { TIERS, type Tier } from "@/types/content";

export const metadata: Metadata = { title: "How to play" };

const SHARE: Record<Tier, string> = {
  pawn: "30% or more",
  knight: "15–30%",
  bishop: "5–15%",
  rook: "1–5%",
  queen: "0.1–1%",
  king: "Under 0.1%",
};

export default function HowToPlayPage() {
  return (
    <Page title="How to play">
      <p className="max-w-[46ch] font-serif text-xl leading-snug">
        Five questions a day, {QUESTION_SECONDS} seconds each. Guess until one counts. The fewer
        people who would say it, the better your piece.
      </p>
      <table className="mt-8 w-full border-collapse">
        <thead className="border-b border-stone text-left text-sm text-ink-soft">
          <tr>
            <th scope="col" className="pb-2 font-normal">
              Piece
            </th>
            <th scope="col" className="pb-2 font-normal">
              Rarity
            </th>
            <th scope="col" className="pb-2 text-right font-normal">
              Points
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone">
          {TIERS.map((t) => (
            <tr key={t}>
              <th scope="row" className="py-2 text-left text-lg font-semibold">
                <span className="flex items-center gap-4">
                  <PieceIcon piece={t} className="h-14" />
                  {PIECE_LABEL[t]}
                </span>
              </th>
              <td className="py-2 text-ink-soft">{SHARE[t]}</td>
              <td className="py-2 text-right text-lg font-semibold tabular-nums">
                {formatPoints(SCORING_CONFIGS.v1.distance[t])}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-5 max-w-[60ch] text-sm text-ink-soft">
        Opening moves are ranked by how often they were played in real Lichess games. Everything
        else is ranked by our editors.
      </p>
      <h2 className="mt-10 mb-4 font-display text-4xl leading-tight">Chess notation</h2>
      <div className="max-w-md">
        <NotationGuide />
      </div>
      <Link href="/play" className="btn btn-primary mt-8">
        Play today’s challenge
      </Link>
    </Page>
  );
}
