"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { LoadError } from "@/components/layout/Page";
import { PieceIcon } from "@/components/progression/PieceArt";
import { api, messageOf } from "@/lib/api/client";
import { useApi } from "@/lib/api/useApi";
import type { MeView, ResultsView, RevealedAttempt } from "@/lib/game/contracts";
import { formatChallengeNumber } from "@/lib/game/daily";
import { PIECE_LABEL } from "@/lib/game/pieces";
import { formatPoints } from "@/lib/game/points";
import { shareText } from "@/lib/game/share";
import { MAX_DISTANCE } from "@/lib/scoring/config";
import { Countdown } from "./Countdown";
import { DistributionChart } from "./DistributionChart";
import { MISS_LABEL } from "./Reveal";

export function Results() {
  const date = useSearchParams().get("date");
  const { data, error, reload } = useApi<ResultsView>(
    `/api/game/results${date ? `?date=${encodeURIComponent(date)}` : ""}`,
  );
  const { data: me } = useApi<MeView>("/api/me");

  if (error && (error.code === "NOT_FOUND" || error.code === "NOT_SIGNED_IN")) {
    return (
      <>
        <h1 className="font-display text-5xl">No result yet</h1>
        <Link href="/play" className="btn btn-primary mt-8">
          Play today’s challenge
        </Link>
      </>
    );
  }
  if (error) return <LoadError message={error.message} onRetry={reload} />;
  if (!data)
    return (
      <p role="status" className="text-ink-soft">
        Loading your result…
      </p>
    );

  const { session, distribution } = data;
  return (
    <>
      <h1>
        <span className="block text-ink-soft">
          Challenge {formatChallengeNumber(session.challenge.number)}
        </span>
        <span className="font-display leading-none">
          <span className="text-[6rem] tabular-nums lining-nums sm:text-[8rem]" data-testid="total">
            {formatPoints(session.totalDistance)}
          </span>
          <span className="text-4xl text-ink-soft"> / {formatPoints(MAX_DISTANCE)}</span>
        </span>
      </h1>

      <div className="mt-6">
        <DistributionChart score={session.totalDistance} distribution={distribution} />
      </div>

      <ol className="mt-9 divide-y divide-stone border-y border-stone">
        {session.attempts.map((a) => (
          <AnswerRow key={a.attemptId} attempt={a} />
        ))}
      </ol>

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
        <ShareButton result={data} />
        <p className="text-ink-soft">
          Next in <Countdown className="font-semibold text-ink" />
        </p>
        {me?.mode === "supabase" && me.player?.isGuest && (
          <Link href="/auth" className="prose-link py-1">
            Save your progress
          </Link>
        )}
      </div>
    </>
  );
}

function ShareButton({ result }: { result: ResultsView }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const { session } = result;
  const text = shareText({
    number: session.challenge.number,
    score: session.totalDistance,
    tiers: session.attempts.map((a) => a.tier),
  });

  const share = async () => {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) {
      try {
        return await navigator.share({ text });
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
      setTimeout(() => setState("idle"), 2500);
    } catch {
      setState("manual");
    }
  };

  return (
    <div className="max-w-full">
      <button type="button" className="btn btn-primary min-w-44" onClick={share}>
        {state === "copied" ? "Copied" : "Share result"}
      </button>
      <span role="status" className="sr-only">
        {state === "copied" ? "Result copied to the clipboard" : ""}
      </span>
      {state === "manual" && (
        <div className="mt-4">
          <label htmlFor="share-text" className="text-sm text-ink-soft">
            Copying is blocked here. Select the text instead.
          </label>
          <textarea
            id="share-text"
            readOnly
            rows={4}
            className="mt-1 w-full border border-stone bg-transparent p-3"
            value={text}
            onFocus={(e) => e.target.select()}
          />
        </div>
      )}
    </div>
  );
}

function AnswerRow({ attempt: a }: { attempt: RevealedAttempt }) {
  const [reporting, setReporting] = useState(false);
  return (
    <li className="py-3" data-testid="answer-row">
      <div className="flex items-center gap-4">
        <span className="grid h-14 w-7 shrink-0 place-items-center">
          {a.tier ? (
            <PieceIcon piece={a.tier} className="h-14" label={PIECE_LABEL[a.tier]} />
          ) : (
            <span aria-hidden className="block h-0.5 w-4 bg-ink-soft" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-ink-soft">{a.prompt}</p>
          <p className="font-serif text-xl break-words">
            {a.correct ? (
              a.canonical
            ) : a.submitted ? (
              <s className="decoration-brick decoration-1">{a.submitted}</s>
            ) : (
              MISS_LABEL[a.status]
            )}
          </p>
          {a.submitted && !a.correct && !reporting && (
            <button
              type="button"
              className="prose-link py-1 text-sm text-ink-soft"
              onClick={() => setReporting(true)}
            >
              This should have counted
            </button>
          )}
        </div>
        <span className="text-lg font-semibold tabular-nums">{formatPoints(a.distance)}</span>
      </div>
      {reporting && <ReportForm attemptId={a.attemptId} />}
    </li>
  );
}

function ReportForm({ attemptId }: { attemptId: string }) {
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  if (state === "sent")
    return (
      <p role="status" className="mt-3 text-sm">
        Thank you. We will review it.
      </p>
    );
  return (
    <form
      className="mt-3 flex flex-wrap items-end gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        setError(null);
        try {
          await api("/api/answers/report", { attemptId, text });
          setState("sent");
        } catch (err) {
          setError(messageOf(err));
          setState("idle");
        }
      }}
    >
      <div className="min-w-0 flex-1 basis-64">
        <label htmlFor={`report-${attemptId}`} className="text-sm text-ink-soft">
          Why should it count? A source helps.
        </label>
        <input
          id={`report-${attemptId}`}
          autoFocus
          className="field"
          minLength={3}
          maxLength={500}
          required
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <button className="btn btn-quiet" disabled={state === "sending" || text.trim().length < 3}>
        Send
      </button>
      {error && (
        <p role="alert" className="basis-full text-sm text-brick">
          {error}
        </p>
      )}
    </form>
  );
}
