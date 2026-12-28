"use client";

import { useEffect, useState } from "react";
import {
  challengeNumber,
  formatChallengeNumber,
  localDate,
  nextChallengeAt,
} from "@/lib/game/daily";

const pad = (n: number) => String(n).padStart(2, "0");

/** The time on this device. Null until mounted, because the server cannot know where it is. */
function useNow(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  return now;
}

function TimeLeft({ now, className = "" }: { now: Date | null; className?: string }) {
  const left = now && Math.ceil((nextChallengeAt(now).getTime() - now.getTime()) / 1000);
  return (
    <span className={`tabular-nums ${className}`} role="timer" aria-live="off">
      {left === null
        ? "--:--:--"
        : `${pad(Math.floor(left / 3600))}:${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}`}
    </span>
  );
}

/** Time until midnight where the player is. */
export function Countdown({ className }: { className?: string }) {
  return <TimeLeft now={useNow()} className={className} />;
}

/** Today's number and the time until the next one. */
export function NextChallenge() {
  const now = useNow();
  return (
    <p>
      <span className="tabular-nums">
        {now ? formatChallengeNumber(challengeNumber(localDate(now))) : "#---"}
      </span>
      , next in <TimeLeft now={now} />
    </p>
  );
}
