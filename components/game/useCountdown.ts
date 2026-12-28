"use client";

import { useEffect, useState } from "react";
import { QUESTION_SECONDS } from "@/lib/scoring/config";

const TICK_MS = 100;

/**
 * Milliseconds left until an absolute deadline, on the server's clock. Always recomputed from the
 * deadline, so throttled tabs, sleep and refreshes cannot stretch it.
 */
export function useCountdown(deadlineAt: string | null, clockOffset: number): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadlineAt) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, TICK_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadlineAt]);
  if (!deadlineAt) return null;
  return Math.min(
    QUESTION_SECONDS * 1000,
    Math.max(0, Date.parse(deadlineAt) - (now + clockOffset)),
  );
}
