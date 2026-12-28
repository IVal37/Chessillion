"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useProgression } from "@/components/progression/useProgression";
import { QUESTIONS_PER_CHALLENGE } from "@/lib/scoring/config";
import { GameHeader } from "./GameHeader";
import { PositionBoard } from "./PositionBoard";
import { Stage } from "./Stage";
import { TextAnswer } from "./TextAnswer";
import { Timer, TimerBar } from "./Timer";
import { useGame } from "./useGame";

/**
 * A turn has two screens that never share the page: the question with its answer box, then the
 * board with the climb.
 */
export function Game() {
  const router = useRouter();
  const progression = useProgression();
  const game = useGame(progression);
  const { state, session, active, reveal } = game;

  useEffect(() => {
    if (state === "RESULTS") router.replace("/results");
  }, [router, state]);

  const board = active?.question.board;
  const inQuestion = state === "QUESTION_ACTIVE" || state === "SUBMITTING";
  const climbing = state === "ANSWER_REVEAL" || state === "PIECE_MOVING";
  // The board stays up until the next question, or the results page, is ready to replace it.
  const onStage =
    reveal !== null &&
    (climbing || ["NEXT_QUESTION", "QUESTION_LOADING", "RESULTS"].includes(state));

  // When the button becomes available, move focus to it so Enter continues the game.
  const continueRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (state === "NEXT_QUESTION" || state === "READY")
      continueRef.current?.focus({ preventScroll: true });
  }, [state]);

  if (onStage)
    return (
      <div className="flex min-h-dvh flex-col" data-testid="game" data-state={state}>
        <Stage
          attempt={reveal}
          progression={progression}
          total={session?.totalDistance ?? 0}
          // The strip gains a piece only once the board has finished showing it.
          earned={(session?.attempts ?? [])
            .filter((a) => !(climbing && a.index === reveal.index))
            .map((a) => a.tier)}
          landed={!climbing}
          ready={state === "NEXT_QUESTION"}
          isLast={game.isLast}
          onNext={game.isLast ? game.finish : game.openNext}
          buttonRef={continueRef}
        />
      </div>
    );

  return (
    <div className="flex min-h-dvh flex-col" data-testid="game" data-state={state}>
      <GameHeader />
      <main className="flex flex-1 flex-col px-4 pt-3 pb-8 sm:px-8 sm:pt-6 lg:px-12 lg:pt-[clamp(1rem,11vh,7.5rem)]">
        <div className={`mx-auto w-full ${inQuestion && board ? "max-w-4xl" : "max-w-2xl"}`}>
          {inQuestion && active && (
            <>
              <div className="flex min-h-14 items-end justify-between gap-4 pb-2 sm:min-h-[4.75rem] sm:pb-3">
                <p className="text-lg" data-testid="question-number">
                  <span className="sr-only">Question </span>
                  {active.index + 1}
                  <span aria-hidden>/</span>
                  <span className="sr-only"> of </span>
                  {QUESTIONS_PER_CHALLENGE}
                </p>
                <Timer remaining={game.remaining} />
              </div>
              <TimerBar remaining={game.remaining} />
            </>
          )}

          {inQuestion && active && (
            <section
              aria-labelledby="prompt"
              className={`pt-4 sm:pt-5 lg:pt-6 ${board ? "sm:grid sm:grid-cols-[19rem_1fr] sm:grid-rows-[auto_1fr] sm:gap-x-8 lg:grid-cols-[24rem_1fr] lg:gap-x-12" : ""}`}
            >
              <h1
                id="prompt"
                tabIndex={-1}
                className="font-serif text-[1.4rem] leading-[1.25] sm:text-3xl lg:text-4xl"
                aria-live="polite"
              >
                {active.question.prompt}
              </h1>
              {board && (
                <PositionBoard
                  placement={board}
                  className="mx-auto mt-4 w-60 sm:col-start-1 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:w-full"
                />
              )}
              <div className="mt-5 lg:mt-7">
                <TextAnswer
                  key={active.index}
                  label={active.question.kind === "move" ? "Your move" : "Your answer"}
                  disabled={state === "SUBMITTING"}
                  onSubmit={game.answer}
                />
                {game.wrong && (
                  <p role="alert" className="mt-3 break-words text-brick" data-testid="wrong">
                    <s className="decoration-1">{game.wrong}</s> Try again
                  </p>
                )}
                {game.notice && (
                  <p role="alert" className="mt-3 text-brick">
                    {game.notice}
                  </p>
                )}
              </div>
            </section>
          )}

          {(state === "READY" || state === "QUESTION_LOADING") && session && (
            <section aria-labelledby="ready" className="pt-6">
              <h1 id="ready" className="font-display text-5xl leading-[1.05] sm:text-6xl">
                {session.currentIndex === 0 ? "Ready?" : "Welcome back"}
              </h1>
              <p className="mt-4 text-lg text-ink-soft">
                {session.currentIndex === 0
                  ? "Five questions, 25 seconds each."
                  : `Question ${session.currentIndex + 1} of ${QUESTIONS_PER_CHALLENGE}`}
              </p>
              <button
                ref={continueRef}
                type="button"
                className="btn btn-primary mt-8 min-w-44"
                disabled={state !== "READY"}
                onClick={game.openNext}
              >
                {session.currentIndex === 0 ? "Begin" : "Continue"}
              </button>
            </section>
          )}

          {(state === "LOADING" || state === "HOME" || state === "RESULTS") && (
            <p role="status" className="pt-6 text-ink-soft">
              {state === "RESULTS" ? "Adding up your score…" : "Loading…"}
            </p>
          )}

          {state === "ERROR" && (
            <section role="alert" className="pt-6">
              <h1 className="font-display text-5xl leading-[1.05]">The game paused</h1>
              <p className="mt-4 max-w-[48ch] text-lg text-ink-soft">
                {game.error} Your progress is saved.
              </p>
              <button type="button" className="btn btn-primary mt-8" onClick={game.retry}>
                Reconnect
              </button>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
