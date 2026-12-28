import { QUESTION_SECONDS } from "@/lib/scoring/config";

const URGENT_SECONDS = 5;

export function Timer({ remaining }: { remaining: number | null }) {
  const ms = remaining ?? QUESTION_SECONDS * 1000;
  const seconds = Math.ceil(ms / 1000);
  const urgent = remaining !== null && seconds <= URGENT_SECONDS;
  return (
    <div className={`text-right ${urgent ? "text-brick" : ""}`}>
      <div
        role="timer"
        aria-label={`${seconds} seconds left`}
        data-testid="timer"
        className="font-display text-[3.25rem] leading-[0.85] tabular-nums lining-nums sm:text-7xl"
      >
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

export function TimerBar({ remaining }: { remaining: number | null }) {
  const share = (remaining ?? 0) / (QUESTION_SECONDS * 1000);
  return (
    <div className="h-[3px] w-full bg-stone" aria-hidden>
      <div
        className={`h-full origin-left ${share * QUESTION_SECONDS <= URGENT_SECONDS ? "bg-brick" : "bg-accent"}`}
        style={{ transform: `scaleX(${share})` }}
      />
    </div>
  );
}
