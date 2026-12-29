"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { Progression } from "@/components/progression/useProgression";
import { api, ApiFailure, messageOf } from "@/lib/api/client";
import { audio } from "@/lib/audio/manager";
import type {
  ActiveQuestion,
  AnswerResponse,
  OpenQuestionResponse,
  RevealedAttempt,
  SessionView,
} from "@/lib/game/contracts";
import { transition } from "@/lib/game/machine";
import { QUESTIONS_PER_CHALLENGE } from "@/lib/scoring/config";
import { ensureSignedIn } from "@/lib/supabase/browser";
import { pressPlay, takeEntrance } from "./entrance";
import { useCountdown } from "./useCountdown";

/** Long enough to take in the new screen before the pawn sets off. */
const VERDICT_PAUSE_MS = 600;
const MISS_PAUSE_MS = 450;
const TIMEOUT_RETRY_MS = 400;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Settle = { kind: "answer" | "timeout"; answer: string };

export function useGame(progression: Progression) {
  const { place, climb } = progression;
  const [state, send] = useReducer(transition, "LOADING");
  const [session, setSession] = useState<SessionView | null>(null);
  const [active, setActive] = useState<ActiveQuestion | null>(null);
  const [reveal, setReveal] = useState<RevealedAttempt | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** The latest wrong answer to the open question. */
  const [wrong, setWrong] = useState<string | null>(null);
  /** The answer in the box has just had its spelling corrected, and waits for a yes. */
  const [respelled, setRespelled] = useState(false);
  const [clockOffset, setClockOffset] = useState(0);

  /** One key per question, reused by every retry of its submission. */
  const idempotencyKey = useRef("");
  /** What is in the answer box right now. When time runs out, it is the last guess. */
  const typed = useRef("");
  /** Synchronous guard: two clicks in the same frame both still see the old React state. */
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const remaining = useCountdown(
    // Judging a guess does not stop the clock.
    state === "QUESTION_ACTIVE" || state === "SUBMITTING" ? (active?.deadlineAt ?? null) : null,
    clockOffset,
  );

  const fail = useCallback((e: unknown) => {
    setError(messageOf(e));
    send("FAIL");
  }, []);

  const syncClock = (serverNow: string) => setClockOffset(Date.parse(serverNow) - Date.now());

  const activate = useCallback(
    (question: ActiveQuestion) => {
      idempotencyKey.current = crypto.randomUUID();
      typed.current = "";
      setActive(question);
      setReveal(null);
      setNotice(null);
      setWrong(null);
      setRespelled(false);
      place(null);
    },
    [place],
  );

  /** Adopts whatever the server says the game looks like now. */
  const adopt = useCallback(
    async (view: SessionView) => {
      setSession(view);
      if (view.status === "completed") return send("SESSION_COMPLETE");
      if (view.active) {
        syncClock(view.serverNow);
        activate(view.active);
        return send("SESSION_ACTIVE");
      }
      send("SESSION_READY");
    },
    [activate],
  );

  /** Identifies the latest load, so an older one that resolves late is ignored. */
  const loadId = useRef(0);
  const loading = state === "LOADING";
  useEffect(() => {
    if (!loading) return;
    const id = ++loadId.current;
    // Not cancelled by an effect cleanup: this flow itself moves on from LOADING to HOME.
    const isCurrent = () => mounted.current && loadId.current === id;
    void (async () => {
      try {
        const { session: existing } = await api<{ session: SessionView | null }>(
          "/api/game/session",
        );
        if (!isCurrent()) return;
        // No clock starts until the player presses the button on the title screen.
        const pressed = takeEntrance();
        const underWay = existing && (existing.active || existing.status === "completed");
        if (!pressed && !underWay) return send("NOT_PRESSED");
        if (existing) return await adopt(existing);
        send("NO_SESSION");
        await ensureSignedIn();
        if (!isCurrent()) return;
        const started = await api<SessionView>("/api/game/start", {});
        if (isCurrent()) await adopt(started);
      } catch (e) {
        if (isCurrent()) fail(e);
      }
    })();
  }, [adopt, fail, loading]);

  /** Shows a verdict, then the climb it earned. The score is already final at this point. */
  const present = useCallback(
    async (attempt: RevealedAttempt, view: SessionView) => {
      setReveal(attempt);
      setSession(view);
      setActive(null);
      send("REVEAL");
      if (attempt.tier) {
        await wait(VERDICT_PAUSE_MS);
        if (!mounted.current) return;
        send("MOVE");
        await climb(attempt.tier);
      } else {
        audio.play("incorrect");
        await wait(MISS_PAUSE_MS);
      }
      if (mounted.current) send("SETTLED");
    },
    [climb],
  );

  const openNext = useCallback(async () => {
    if (!session || busy.current) return;
    busy.current = true;
    audio.unlock();
    send("OPEN_QUESTION");
    try {
      const response = await api<OpenQuestionResponse>("/api/game/question/open", {
        sessionId: session.id,
        index: session.currentIndex,
      });
      if (!mounted.current) return;
      if (response.state === "settled") {
        // Decided elsewhere, such as in another tab. Catch up without replaying the climb.
        place(response.attempt.tier);
        setReveal(response.attempt);
        setSession(response.session);
        send("REVEAL");
        send("SETTLED");
      } else {
        syncClock(response.serverNow);
        activate(response.active);
        send("QUESTION_SHOWN");
      }
    } catch (e) {
      fail(e);
    } finally {
      busy.current = false;
    }
  }, [activate, fail, place, session]);

  // The question needs no more than the button that led here.
  const starting = state === "READY";
  useEffect(() => {
    if (!starting) return;
    const soon = setTimeout(() => void openNext());
    return () => clearTimeout(soon);
  }, [openNext, starting]);

  const settle = useCallback(
    /** Resolves to what the answer box should now say, or null to leave it alone. */
    async (input: Settle): Promise<string | null> => {
      if (!session || !active || busy.current) return null;
      busy.current = true;
      audio.unlock();
      setNotice(null);
      setWrong(null);
      setRespelled(false);
      send("SUBMIT");
      try {
        const { kind, ...rest } = input;
        const result = await api<AnswerResponse>(`/api/game/${kind}`, {
          ...rest,
          sessionId: session.id,
          index: active.index,
          idempotencyKey: idempotencyKey.current,
        });
        busy.current = false;
        if (!mounted.current) return null;
        if (result.state === "wrong") {
          audio.play("incorrect");
          setWrong(result.submitted);
          send("SUBMIT_REJECTED");
          return (typed.current = "");
        }
        if (result.state === "respelled") {
          setRespelled(true);
          send("SUBMIT_REJECTED");
          return (typed.current = result.meant);
        }
        await present(result.attempt, result.session);
      } catch (e) {
        if (e instanceof ApiFailure && (e.code === "NOT_A_MOVE" || e.code === "BAD_REQUEST")) {
          setNotice(e.message);
          send("SUBMIT_REJECTED");
        } else if (e instanceof ApiFailure && e.code === "TOO_EARLY") {
          await wait(TIMEOUT_RETRY_MS);
          send("SUBMIT_REJECTED");
        } else {
          fail(e);
        }
      } finally {
        busy.current = false;
      }
      return null;
    },
    [active, fail, present, session],
  );

  const expired = remaining === 0 && state === "QUESTION_ACTIVE";
  useEffect(() => {
    if (expired) void settle({ kind: "timeout", answer: typed.current });
  }, [expired, settle]);

  return {
    state,
    session,
    active,
    reveal,
    error,
    notice,
    wrong,
    respelled,
    remaining,
    isLast: (session?.currentIndex ?? 0) >= QUESTIONS_PER_CHALLENGE,
    openNext,
    answer: (answer: string) => settle({ kind: "answer", answer }),
    type: (text: string) => {
      typed.current = text;
      setRespelled(false);
    },
    finish: () => {
      audio.play("complete");
      send("FINISH");
    },
    retry: () => {
      setError(null);
      pressPlay();
      send("RETRY");
    },
  };
}
