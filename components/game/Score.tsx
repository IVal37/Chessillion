"use client";

import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { formatPoints } from "@/lib/game/points";

const COUNT_SECONDS = 0.7;

/** Today's score. Once the climb is over, what it earned pops up beside it and is added on. */
export function Score({
  before,
  earned,
  landed,
}: {
  before: number;
  earned: number;
  landed: boolean;
}) {
  const reduced = useReducedMotion() ?? false;
  const [counted, setCounted] = useState(before);
  const popped = landed && earned > 0;

  useEffect(() => {
    if (!popped || reduced) return;
    const count = animate(before, before + earned, {
      duration: COUNT_SECONDS,
      delay: 0.25,
      ease: "easeOut",
      onUpdate: setCounted,
    });
    return () => count.stop();
  }, [before, earned, popped, reduced]);

  const shown = popped ? (reduced ? before + earned : counted) : before;
  return (
    <div className="flex items-baseline gap-x-3 pixel-shadow font-display leading-none tabular-nums lining-nums lg:gap-x-6">
      <p className="text-5xl lg:text-7xl">
        <span className="sr-only">Score {formatPoints(popped ? before + earned : before)}</span>
        <span aria-hidden data-testid="score">
          {formatPoints(shown)}
        </span>
      </p>
      {/* The empty character holds the line's height, so nothing below moves when the points pop. */}
      <p
        role="status"
        className="points-shadow text-6xl text-[#ffc651] before:content-['\200b'] lg:text-8xl"
        data-testid="points"
      >
        {popped && (
          <motion.span
            className="inline-block origin-bottom-left"
            initial={reduced ? false : { scale: 0.2, opacity: 0, y: 14 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 15 }}
          >
            +{formatPoints(earned)}
          </motion.span>
        )}
      </p>
    </div>
  );
}
