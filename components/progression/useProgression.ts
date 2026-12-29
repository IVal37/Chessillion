"use client";

import {
  animate,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
} from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { audio } from "@/lib/audio/manager";
import { TIERS, type Tier } from "@/types/content";
import { stepCenter } from "./geometry";

const STEP_SECONDS = 0.27;
/** In tiles, like the rest of the board. */
const HOP = 0.65;

const pause = (seconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, seconds * 1000));

/**
 * One question's climb. The piece starts as a pawn below the first step and becomes each piece it
 * lands on, stopping at the rarity the server awarded. This only shows a result, never decides it.
 */
export function useProgression() {
  const reduced = useReducedMotion() ?? false;
  const position = useMotionValue(0);
  const lift = useMotionValue(0);
  const stretch = useMotionValue(1);
  const glow = useMotionValue(0);
  const x = useTransform(position, (s) => stepCenter(s).x);
  const y = useTransform(position, (s) => stepCenter(s).y);

  const [step, setStep] = useState(0);
  const running = useRef<AnimationPlaybackControls[]>([]);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      running.current.forEach((a) => a.stop());
    };
  }, []);

  /** Shows a result without the climb, or goes back to the start. */
  const place = useCallback(
    (tier: Tier | null) => {
      const to = tier ? TIERS.indexOf(tier) + 1 : 0;
      position.jump(to);
      glow.jump(tier ? 1 : 0);
      setStep(to);
    },
    [glow, position],
  );

  const climb = useCallback(
    async (tier: Tier) => {
      const run = async (...controls: AnimationPlaybackControls[]) => {
        running.current = controls;
        await Promise.all(controls);
      };
      const last = TIERS.indexOf(tier) + 1;
      for (let to = 1; to <= last; to++) {
        if (reduced) {
          position.jump(to);
          await pause(0.08);
        } else {
          await run(
            animate(position, to, { duration: STEP_SECONDS, ease: [0.45, 0.05, 0.4, 1] }),
            animate(lift, [0, -HOP, 0], { duration: STEP_SECONDS, ease: ["easeOut", "easeIn"] }),
          );
        }
        if (!alive.current) return;
        setStep(to);
        if (to < last) {
          audio.play("move", 0.5 + 0.08 * to);
          if (!reduced)
            running.current.push(animate(stretch, [0.72, 1], { duration: 0.2, ease: "easeOut" }));
        }
      }
      audio.play(tier);
      if (reduced) glow.jump(1);
      else
        await run(
          animate(stretch, [0.6, 1.12, 1], { duration: 0.42, ease: "easeOut" }),
          animate(glow, 1, { duration: 0.3, ease: "easeOut" }),
        );
    },
    [glow, lift, position, reduced, stretch],
  );

  return { step, place, climb, motion: { x, y, lift, stretch, glow } };
}

export type Progression = ReturnType<typeof useProgression>;
