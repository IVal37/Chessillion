"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useProgression } from "@/components/progression/useProgression";
import { QUESTIONS_PER_CHALLENGE } from "@/lib/scoring/config";
import { Hall } from "./Hall";
import { PositionBoard } from "./PositionBoard";
import { Stage } from "./Stage";
import { TextAnswer } from "./TextAnswer";
import { Candles, Timer } from "./Timer";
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

  if (!inQuestion || !active)
    return (
      <Hall state={state}>
        <section role="alert" className="alcove">
          <h1 className="font-display text-4xl leading-[1.05] sm:text-5xl">The game paused</h1>
          <p className="mt-4 max-w-[48ch] text-lg">{game.error} Your progress is saved.</p>
          <button type="button" className="btn btn-gold my-7" onClick={game.retry}>
            Reconnect
          </button>
        </section>
      </Hall>
    );

  return (
    <Hall state={state} wide={!!board}>
      <section aria-labelledby="prompt" className="hall-set">
        <div className="alcove">
          <p className="question-number" data-testid="question-number">
            <span className="sr-only">Question </span>
            {active.index + 1}
            <span aria-hidden>/</span>
            <span className="sr-only"> of </span>
            {QUESTIONS_PER_CHALLENGE}
          </p>
          <Timer remaining={game.remaining} />
          <h1 id="prompt" tabIndex={-1} className="question" aria-live="polite">
            {keepMovesWhole(active.question.prompt)}
          </h1>
          <Candles remaining={game.remaining} />
        </div>
        {board && (
          <div className="hall-picture">
            <PositionBoard placement={board} className="w-full" />
          </div>
        )}
        <TextAnswer
          key={active.index}
          label={active.question.kind === "move" ? "Your move" : "Your answer"}
          disabled={state === "SUBMITTING"}
          onType={game.type}
          onSubmit={game.answer}
        >
          {game.wrong ? (
            <p role="alert" className="answer-note" data-wrong data-testid="wrong">
              <s className="decoration-2">{game.wrong}</s> Incorrect, try again
            </p>
          ) : game.respelled ? (
            <p role="status" className="answer-note text-ink" data-testid="respelled">
              Is this what you meant?
            </p>
          ) : (
            game.notice && (
              <p role="alert" className="answer-note">
                {game.notice}
              </p>
            )
          )}
        </TextAnswer>
      </section>
    </Hall>
  );
}
