import { QUESTION_SECONDS } from "@/lib/scoring/config";

const URGENT_SECONDS = 5;

export function Timer({ remaining }: { remaining: number | null }) {
  const ms = remaining ?? QUESTION_SECONDS * 1000;
  const seconds = Math.ceil(ms / 1000);
  const urgent = remaining !== null && seconds <= URGENT_SECONDS;
  return (
    <div className={`text-right ${urgent ? "text-brick" : "text-accent"}`}>
      <div
        role="timer"
        aria-label={`${seconds} seconds left`}
        data-testid="timer"
        className="font-display text-6xl leading-[0.8] tabular-nums lining-nums roomy:text-8xl"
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

/** One block for each second. */
export function TimerBar({ remaining }: { remaining: number | null }) {
  const seconds = Math.ceil((remaining ?? 0) / 1000);
  const lit = seconds <= URGENT_SECONDS ? "bg-brick" : "bg-accent";
  return (
    <div className="flex gap-0.5 roomy:gap-1" aria-hidden>
      {Array.from({ length: QUESTION_SECONDS }, (_, i) => (
        <span key={i} className={`h-2.5 flex-1 roomy:h-3.5 ${i < seconds ? lit : "bg-stone"}`} />
      ))}
    </div>
  );
}
