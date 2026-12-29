"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type MouseEvent } from "react";
import { useApi } from "@/lib/api/useApi";
import { audio } from "@/lib/audio/manager";
import type { SessionView } from "@/lib/game/contracts";
import { localDate } from "@/lib/game/daily";
import { pressPlay } from "./entrance";
import { prepareWalk, walkIn } from "./gate";

const START = "Start today’s challenge";

/** The same button on the other pages. */
export function StartLink({ className }: { className: string }) {
  return (
    <Link href="/play" className={`btn btn-primary ${className}`} onClick={() => pressPlay()}>
      {START}
    </Link>
  );
}

export function PlayLink() {
  const { data, reload } = useApi<{ session: SessionView | null }>("/api/game/session");
  // A page left open past midnight offers the new challenge.
  useEffect(() => {
    let day = localDate(new Date());
    const timer = setInterval(() => {
      const today = localDate(new Date());
      if (today !== day) reload();
      day = today;
    }, 1000);
    return () => clearInterval(timer);
  }, [reload]);
  const router = useRouter();
  /** Ends the walk if the player leaves the page in the middle of it. */
  const walk = useRef<AbortController | null>(null);
  useEffect(() => {
    prepareWalk().catch(() => undefined);
    return () => walk.current?.abort();
  }, []);

  const session = data?.session;
  const done = session?.status === "completed";
  const underWay = !!session && (session.currentIndex > 0 || session.active !== null);
  const start = async (e: MouseEvent<HTMLAnchorElement>) => {
    // A new tab or window is the browser's business.
    if (done || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    // Halfway through, the pawn is already inside.
    const page = underWay ? null : e.currentTarget.closest<HTMLElement>(".title-page");
    if (!page) return pressPlay();
    e.preventDefault();
    if (walk.current) return;
    audio.unlock();
    const { signal } = (walk.current = new AbortController());
    await walkIn(page, signal);
    if (signal.aborted) return;
    pressPlay({ throughGate: true });
    router.push("/play");
  };
  const label = done ? "See today’s result" : underWay ? "Continue today’s challenge" : START;
  return (
    <Link
      href={done ? "/results" : "/play"}
      className="btn btn-gold min-h-14 px-8 text-[1.75rem]"
      onClick={start}
    >
      {label}
    </Link>
  );
}
