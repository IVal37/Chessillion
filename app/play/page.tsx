import type { Metadata } from "next";
import { Game } from "@/components/game/Game";

export const metadata: Metadata = { title: "Today’s challenge" };

export default function PlayPage() {
  return <Game />;
}
