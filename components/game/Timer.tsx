import type { CSSProperties } from "react";
import { QUESTION_SECONDS } from "@/lib/scoring/config";

const URGENT_SECONDS = 5;
/** As many candles as fit on the sill of a phone. */
const CANDLES = 20;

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

/** The candles go out one by one until time is up. */
export function Candles({ remaining }: { remaining: number | null }) {
  const burning = Math.ceil(((remaining ?? 0) / 1000 / QUESTION_SECONDS) * CANDLES);
  return (
    <div className="candles" style={{ "--burning": burning } as CSSProperties} aria-hidden>
      {Array.from({ length: CANDLES }, (_, i) => (
        <span key={i} data-out={i >= burning || undefined} />
      ))}
    </div>
  );
}
