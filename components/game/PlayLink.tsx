"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useApi } from "@/lib/api/useApi";
import type { SessionView } from "@/lib/game/contracts";
import { localDate } from "@/lib/game/daily";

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
  const session = data?.session;
  const done = session?.status === "completed";
  const label = done
    ? "See today’s result"
    : session && session.currentIndex > 0
      ? "Continue today’s challenge"
      : "Play today’s challenge";
  return (
    <Link href={done ? "/results" : "/play"} className="btn btn-gold min-h-14 px-8 text-[1.75rem]">
      {label}
    </Link>
  );
}
