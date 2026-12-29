"use client";

import { useState, type ReactNode } from "react";
import { cameThroughGate } from "./entrance";
import { GameHeader } from "./GameHeader";
import type { GameState } from "@/lib/game/machine";

/** Inside the castle: the question is part of the wall, and the pawn waits on the path below it. */
export function Hall({
  state,
  wide = false,
  children,
}: {
  state: GameState;
  /** Makes room for a position beside the question. */
  wide?: boolean;
  children: ReactNode;
}) {
  // The walk through the gate ends in the dark, so the hall lights up from there.
  const [dark] = useState(cameThroughGate);
  return (
    <div
      className="hall-page relative isolate flex min-h-dvh flex-col overflow-hidden"
      data-testid="game"
      data-state={state}
      data-wide={wide || undefined}
    >
      <div className="hall-header text-ivory">
        <GameHeader />
      </div>
      {(["left", "right"] as const).map((side) => (
        <div key={side} className={`hall-side hall-side-${side}`} aria-hidden>
          <div className="hall-side-inner">
            <div className="hall-window" />
            <div className="hall-torch" />
          </div>
        </div>
      ))}
      <main className="hall-main flex flex-1 flex-col items-center px-3 sm:px-6">
        {children}
        <div className="relative min-h-5 w-full flex-1" aria-hidden>
          <div className="hall-floor">
            <div className="hall-pawn" />
          </div>
        </div>
      </main>
      {dark && <div className="hall-dark" aria-hidden />}
    </div>
  );
}
