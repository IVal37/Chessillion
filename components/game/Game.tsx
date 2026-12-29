"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useProgression } from "@/components/progression/useProgression";
import { QUESTIONS_PER_CHALLENGE } from "@/lib/scoring/config";
import { Hall } from "./Hall";
import { PositionBoard } from "./PositionBoard";
import { Stage } from "./Stage";
import { TextAnswer } from "./TextAnswer";
import { Timer, TimerBar } from "./Timer";
import { useGame } from "./useGame";

/** Never ends a line between a move's number and the move, as in "3. Bc4". */
const keepMovesWhole = (prompt: string) =>
  prompt.replace(/(\b\d+[.…]) (?=[a-hKQRBNO])/g, "$1\u00a0");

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
    if (state === "TITLE") router.replace("/");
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
    if (state === "NEXT_QUESTION") continueRef.current?.focus({ preventScroll: true });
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

  if (!inQuestion && state !== "ERROR")
    return (
      <Hall state={state}>
        <p role="status" className="hall-wait">
          {state === "RESULTS" ? "Adding up your score…" : "Loading…"}
        </p>
      </Hall>
    );

  return (
    <Hall state={state} wide={inQuestion && !!board} banner>
      <div
        className={
          inQuestion && board
            ? "sm:grid sm:grid-cols-[20rem_1fr] sm:gap-x-9 xl:grid-cols-[30rem_1fr] xl:gap-x-12"
            : ""
        }
      >
        {inQuestion && active && (
          <>
            <div>
              <div className="flex items-end justify-between gap-4 pb-3 roomy:pb-4">
                <p
                  className="font-display text-3xl leading-[0.8] roomy:text-5xl roomy:leading-[0.8]"
                  data-testid="question-number"
                >
                  <span className="sr-only">Question </span>
                  {active.index + 1}
                  <span aria-hidden>/</span>
                  <span className="sr-only"> of </span>
                  {QUESTIONS_PER_CHALLENGE}
                </p>
                <Timer remaining={game.remaining} />
              </div>
              <TimerBar remaining={game.remaining} />
            </div>

            <section aria-labelledby="prompt" className="contents">
              <h1
                id="prompt"
                tabIndex={-1}
                className={`pt-5 font-display text-[2rem] leading-[1.02] roomy:pt-7 ${board ? "roomy:text-4xl roomy:lg:text-5xl" : "roomy:text-5xl roomy:lg:pt-9 roomy:lg:text-[4rem] roomy:lg:leading-none"}`}
                aria-live="polite"
              >
                {keepMovesWhole(active.question.prompt)}
              </h1>
              {board && (
                <PositionBoard
                  placement={board}
                  className="mx-auto mt-4 w-60 sm:col-start-1 sm:row-span-3 sm:row-start-1 sm:mt-0 sm:w-full"
                />
              )}
              <div className={`mt-5 roomy:mt-7 ${board ? "" : "roomy:lg:mt-9"}`}>
                <TextAnswer
                  key={active.index}
                  label={active.question.kind === "move" ? "Your move" : "Your answer"}
                  disabled={state === "SUBMITTING"}
                  onType={game.type}
                  onSubmit={game.answer}
                >
                  {game.wrong ? (
                    <p role="alert" className="min-w-0 break-words text-brick" data-testid="wrong">
                      <s className="decoration-2">{game.wrong}</s> Try again
                    </p>
                  ) : (
                    game.notice && (
                      <p role="alert" className="min-w-0 text-brick">
                        {game.notice}
                      </p>
                    )
                  )}
                </TextAnswer>
              </div>
            </section>
          </>
        )}

        {state === "ERROR" && (
          <section role="alert">
            <h1 className="font-display text-5xl leading-[1.05]">The game paused</h1>
            <p className="mt-4 max-w-[48ch] text-lg text-ink-soft">
              {game.error} Your progress is saved.
            </p>
            <button type="button" className="btn btn-gold btn-large mt-8" onClick={game.retry}>
              Reconnect
            </button>
          </section>
        )}
      </div>
    </Hall>
  );
}
