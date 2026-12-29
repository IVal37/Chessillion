"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import { memo } from "react";
import { PIECE_LABEL } from "@/lib/game/pieces";
import { TIERS, type Tier } from "@/types/content";
import { BOUNDS, PIECE_BOX, stepCenter, type Point } from "./geometry";
import type { Progression } from "./useProgression";

/** The style sheet sets the size of a tile, always so that the art keeps whole pixels. */
const tiles = (n: number) => `calc(var(--tile) * ${n})`;
/** The part that must stay in view: the seven squares of the path and the tallest piece. */
const FRAME = { left: 1, top: -4.4, width: 8, height: 5.9 };

/** Places a picture of the given size so that `anchor`, measured from its corner, is at `at`. */
const place = (at: Point, width: number, height: number, anchor: Point) => ({
  left: tiles(at.x - anchor.x - FRAME.left),
  top: tiles(at.y - anchor.y - FRAME.top),
  width: tiles(width),
  height: tiles(height),
});

const ORIGIN = { x: 0, y: 0 };
const PIECE = [
  PIECE_BOX.width,
  PIECE_BOX.height,
  { x: PIECE_BOX.width / 2, y: PIECE_BOX.foot },
] as const;
const RING = [3, 1.5, { x: 1.5, y: 0.75 }] as const;

const sprite = (tier: Tier, waiting: boolean) => ({
  backgroundPosition: `${(TIERS.indexOf(tier) / (TIERS.length - 1)) * 100}% ${waiting ? 100 : 0}%`,
});

const Board = memo(function Board() {
  return (
    <div
      className="climb-board"
      style={place(ORIGIN, BOUNDS.right - BOUNDS.left, (BOUNDS.bottom - BOUNDS.top) / 2, {
        x: -BOUNDS.left,
        y: -BOUNDS.top / 2,
      })}
    />
  );
});

/** The six steps double as the legend: each piece waits on its own, and its square lights up. */
const Steps = memo(function Steps({ step }: { step: number }) {
  return (
    <>
      {TIERS.map((tier, i) => (
        <div
          key={tier}
          className="climb-lit"
          style={{ ...place(stepCenter(i + 1), 2, 1, { x: 1, y: 0.5 }), opacity: +(i < step) }}
        />
      ))}
      {TIERS.map((tier, i) => (
        <div
          key={tier}
          className="climb-piece"
          style={{
            ...place(stepCenter(i + 1), ...PIECE),
            ...sprite(tier, true),
            opacity: +(i >= step),
          }}
        />
      )).toReversed()}
    </>
  );
});

const useTiles = (value: MotionValue<number>) => useTransform(value, tiles);

export function ProgressionBoard({
  progression,
  className = "",
}: {
  progression: Progression;
  className?: string;
}) {
  const { step, motion: m } = progression;
  const tier = TIERS[step - 1];
  const x = useTiles(m.x);
  const y = useTiles(m.y);
  const lift = useTiles(m.lift);
  const ringScale = useTransform(m.glow, [0, 1], [0.6, 1]);

  return (
    <div
      className={`climb flex items-center justify-center ${className}`}
      role="img"
      aria-label={
        tier
          ? `Your piece became a ${PIECE_LABEL[tier].toLowerCase()}.`
          : "Six steps, from pawn to king. The rarer the answer, the higher the piece climbs."
      }
      data-testid="progression"
      data-piece={tier ?? "none"}
    >
      <div
        className="relative isolate shrink-0"
        style={{ width: tiles(FRAME.width), height: tiles(FRAME.height) }}
        aria-hidden
      >
        <Board />
        <Steps step={step} />
        <motion.div className="absolute inset-0" style={{ x, y }}>
          <motion.div
            className="climb-ring"
            style={{ ...place(ORIGIN, ...RING), opacity: m.glow, scale: ringScale }}
          />
          <motion.div
            className="climb-piece origin-[50%_88%]"
            style={{
              ...place(ORIGIN, ...PIECE),
              ...sprite(tier ?? "pawn", false),
              y: lift,
              scaleY: m.stretch,
            }}
          />
        </motion.div>
      </div>
    </div>
  );
}
