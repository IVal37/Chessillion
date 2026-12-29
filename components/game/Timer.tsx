import type { CSSProperties } from "react";
import { QUESTION_SECONDS } from "@/lib/scoring/config";

const URGENT_SECONDS = 5;

/** The seconds, cut into the keystone above the question. */
export function Timer({ remaining }: { remaining: number | null }) {
  const ms = remaining ?? QUESTION_SECONDS * 1000;
  const seconds = Math.ceil(ms / 1000);
  const urgent = remaining !== null && seconds <= URGENT_SECONDS;
  return (
    <div className="keystone" data-urgent={urgent || undefined}>
      <div role="timer" aria-label={`${seconds} seconds left`} data-testid="timer">
        {seconds}
      </div>
      {/* Announced only at useful moments, not on every tick. */}
      <span className="sr-only" aria-live="assertive">
        {remaining !== null && (seconds === 10 || seconds === URGENT_SECONDS)
          ? `${seconds} seconds left`
          : ""}
      </span>
    </div>
  );
}

/** One candle for each second. They go out one by one. */
export function Candles({ remaining }: { remaining: number | null }) {
  const seconds = Math.ceil((remaining ?? 0) / 1000);
  return (
    <div className="candles" style={{ "--burning": seconds } as CSSProperties} aria-hidden>
      {Array.from({ length: QUESTION_SECONDS }, (_, i) => (
        <span key={i} data-out={i >= seconds || undefined} />
      ))}
    </div>
  );
}
