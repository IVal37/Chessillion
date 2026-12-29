import { evaluateAnswer } from "@/lib/questions/evaluate";
import {
  QUESTIONS_PER_CHALLENGE,
  QUESTION_SECONDS,
  SUBMISSION_GRACE_MS,
} from "@/lib/scoring/config";
import { distanceForTier, scoringConfig } from "@/lib/scoring/score";
import type {
  Attempt,
  Challenge,
  FinalizeInput,
  GameRepository,
  Session,
} from "@/lib/repositories/types";
import type { Question } from "@/types/content";
import type {
  ActiveQuestion,
  AnswerResponse,
  OpenQuestionResponse,
  PublicQuestion,
  ResultsView,
  RevealedAttempt,
  SessionView,
  SettleResponse,
} from "./contracts";
import { latestDate, localDate } from "./daily";
import { distributionFor } from "./distribution";
import { GameError } from "./errors";
import { computeStats, type PlayerStats } from "./stats";

/** A client may report expiry slightly before the server's clock agrees. */
const EARLY_TIMEOUT_TOLERANCE_MS = 500;
/** How long after starting an unfinished game may still be resumed once a new day has begun. */
const RESUME_WINDOW_MS = 60 * 60 * 1000;

type Loaded = { session: Session; challenge: Challenge; attempts: Attempt[] };

/**
 * All game rules that involve the server: deadlines, judging, scoring and ordering. It knows
 * nothing about HTTP, authentication or where data lives.
 */
export class GameService {
  constructor(
    private readonly repo: GameRepository,
    private readonly now: () => Date = () => new Date(),
    /** Where the player is. Their challenge changes at midnight there. */
    private readonly timeZone = "UTC",
  ) {}

  async todaysChallenge(): Promise<Challenge> {
    const challenge = await this.repo.challengeForDate(this.today());
    if (!challenge)
      throw new GameError(
        "NO_CHALLENGE",
        "There is no challenge today. Please check back tomorrow.",
      );
    return challenge;
  }

  async start(playerId: string): Promise<SessionView> {
    const resumable = await this.resumableSession(playerId);
    if (resumable) return this.view(await this.load(playerId, resumable.id));
    await this.repo.ensurePlayer(playerId);
    const challenge = await this.todaysChallenge();
    const session = await this.repo.startSession(playerId, challenge.id, this.now());
    return this.view(await this.load(playerId, session.id));
  }

  /** The session to show right now: an unfinished one around midnight, otherwise today's. */
  async current(playerId: string): Promise<SessionView | null> {
    const resumable = await this.resumableSession(playerId);
    const session =
      resumable ?? (await this.repo.findSession(playerId, (await this.todaysChallenge()).id));
    if (!session) return null;
    const loaded = await this.settleIfExpired(await this.load(playerId, session.id));
    return this.view(loaded);
  }

  async openQuestion(
    playerId: string,
    sessionId: string,
    index: number,
  ): Promise<OpenQuestionResponse> {
    const loaded = await this.load(playerId, sessionId);
    const existing = loaded.attempts.find((a) => a.index === index);
    if (existing && existing.status !== "open") return this.settled(loaded, index);
    if (loaded.session.status !== "in_progress" || index !== loaded.session.currentIndex) {
      throw new GameError("WRONG_QUESTION", "That question is not up yet.");
    }
    if (existing) {
      const after = await this.settleIfExpired(loaded);
      if (after !== loaded) return this.settled(after, index);
      return {
        state: "active",
        active: this.active(loaded, existing),
        serverNow: this.now().toISOString(),
      };
    }
    const now = this.now();
    const attempt = await this.repo.openAttempt({
      sessionId,
      index,
      now,
      deadline: new Date(now.getTime() + QUESTION_SECONDS * 1000),
    });
    return {
      state: "active",
      active: this.active(loaded, attempt),
      serverNow: this.now().toISOString(),
    };
  }

  /** A misspelled answer comes back corrected, and counts once the player sends that. */
  answer(
    playerId: string,
    input: { sessionId: string; index: number; answer: string; idempotencyKey: string },
  ): Promise<AnswerResponse> {
    return this.settle(playerId, input, "answered", input.answer);
  }

  /**
   * Ends the question. Whatever was still in the answer box counts as one last guess, and as there
   * is no time left to ask, its spelling is corrected without a word.
   */
  timeout(
    playerId: string,
    input: { sessionId: string; index: number; answer?: string; idempotencyKey: string },
  ): Promise<SettleResponse> {
    return this.settle(playerId, input, "timeout", input.answer);
  }

  async results(playerId: string, date?: string): Promise<ResultsView> {
    const challenge = date
      ? await this.repo.challengeForDate(this.begun(date))
      : await this.todaysChallenge();
    let session = challenge && (await this.repo.findSession(playerId, challenge.id));
    // Someone who finished just after midnight still expects to see the game they just played.
    if (!session && !date) session = await this.recentSession(playerId);
    if (!session || session.status !== "completed") {
      throw new GameError("NOT_FOUND", "You have not finished this challenge yet.");
    }
    const loaded = await this.load(playerId, session.id);
    const counts = await this.repo.scoreCounts(session.challengeId);
    return {
      session: this.view(loaded),
      distribution: distributionFor(session.totalDistance, counts),
    };
  }

  async stats(playerId: string): Promise<PlayerStats> {
    const { games, tiers } = await this.repo.history(playerId);
    return computeStats(games, tiers, this.today());
  }

  async report(playerId: string, attemptId: string, text: string): Promise<void> {
    await this.repo.reportAnswer({ playerId, attemptId, text, now: this.now() });
  }

  // ------------------------------------------------------------------ internals

  private today(): string {
    return localDate(this.now(), this.timeZone);
  }

  /** Anywhere, not just here: a player who flew west may have finished a later day already. */
  private begun(date: string): string {
    if (date > latestDate(this.now()))
      throw new GameError("NOT_FOUND", "That challenge has not been played yet.");
    return date;
  }

  private async recentSession(playerId: string): Promise<Session | null> {
    const latest = await this.repo.latestSession(playerId);
    return latest && this.now().getTime() - Date.parse(latest.startedAt) < RESUME_WINDOW_MS
      ? latest
      : null;
  }

  private async resumableSession(playerId: string): Promise<Session | null> {
    const latest = await this.recentSession(playerId);
    return latest?.status === "in_progress" ? latest : null;
  }

  private async load(playerId: string, sessionId: string): Promise<Loaded> {
    const session = await this.repo.sessionById(sessionId);
    // A session that belongs to someone else is indistinguishable from one that does not exist.
    if (!session || session.playerId !== playerId)
      throw new GameError("NOT_FOUND", "That game could not be found.");
    const [challenge, attempts] = await Promise.all([
      this.repo.challengeById(session.challengeId),
      this.repo.attempts(sessionId),
    ]);
    if (!challenge || challenge.questions.length !== QUESTIONS_PER_CHALLENGE) {
      throw new GameError("UNAVAILABLE", "This challenge could not be loaded.");
    }
    return { session, challenge, attempts };
  }

  private async settle(
    playerId: string,
    input: { sessionId: string; index: number; idempotencyKey: string },
    kind: "timeout",
    lastGuess?: string,
  ): Promise<SettleResponse>;
  private async settle(
    playerId: string,
    input: { sessionId: string; index: number; idempotencyKey: string },
    kind: "answered",
    rawAnswer: string,
  ): Promise<AnswerResponse>;
  private async settle(
    playerId: string,
    input: { sessionId: string; index: number; idempotencyKey: string },
    kind: FinalizeInput["status"],
    rawAnswer?: string,
  ): Promise<AnswerResponse> {
    const loaded = await this.load(playerId, input.sessionId);
    const attempt = loaded.attempts.find((a) => a.index === input.index);
    if (attempt && attempt.status !== "open") {
      return {
        state: "settled",
        attempt: this.reveal(loaded.challenge, attempt),
        session: this.view(loaded),
        duplicate: true,
      };
    }
    if (input.index !== loaded.session.currentIndex)
      throw new GameError("WRONG_QUESTION", "That is not the current question.");
    if (!attempt)
      throw new GameError("QUESTION_NOT_OPEN", "Open the question before answering it.");

    const now = this.now();
    const remaining = Date.parse(attempt.deadlineAt) - now.getTime();
    const miss = {
      submittedAnswer: null,
      canonicalAnswer: null,
      isCorrect: false,
      tier: null,
      distance: 0,
    };
    let outcome: Omit<FinalizeInput, "sessionId" | "index" | "idempotencyKey" | "now">;

    if (kind === "timeout" && remaining > EARLY_TIMEOUT_TOLERANCE_MS) {
      throw new GameError("TOO_EARLY", "There is still time on the clock.");
    } else if (!rawAnswer || remaining < -SUBMISSION_GRACE_MS) {
      outcome = { status: "timeout", ...miss };
    } else {
      const verdict = evaluateAnswer(this.question(loaded.challenge, input.index), rawAnswer);
      if (verdict.outcome === "correct" && verdict.meant && kind === "answered") {
        return { state: "respelled", meant: verdict.meant };
      } else if (verdict.outcome === "correct") {
        const { tier, canonical } = verdict.answer;
        outcome = {
          status: "answered",
          submittedAnswer: verdict.submitted,
          canonicalAnswer: canonical,
          isCorrect: true,
          tier,
          distance: distanceForTier(tier, scoringConfig(loaded.challenge.scoringVersion)),
        };
      } else if (kind === "timeout") {
        outcome = { status: "timeout", ...miss, submittedAnswer: rawAnswer };
      } else if (verdict.outcome === "unreadable") {
        throw new GameError(
          "NOT_A_MOVE",
          "That is not a chess move. The ? explains how to write one.",
        );
      } else {
        const { submitted } = verdict;
        await this.repo.recordMiss({ sessionId: input.sessionId, index: input.index, submitted });
        return { state: "wrong", submitted };
      }
    }

    const result = await this.repo.finalizeAttempt({ ...input, ...outcome, now });
    const after = {
      ...loaded,
      session: result.session,
      attempts: replaceAttempt(loaded.attempts, result.attempt),
    };
    return {
      state: "settled",
      attempt: this.reveal(loaded.challenge, result.attempt),
      session: this.view(after),
      duplicate: result.duplicate,
    };
  }

  /** Records a timeout for an open question whose deadline has passed, e.g. while disconnected. */
  private async settleIfExpired(loaded: Loaded): Promise<Loaded> {
    const open = loaded.attempts.find((a) => a.status === "open");
    const now = this.now();
    if (!open || now.getTime() <= Date.parse(open.deadlineAt)) return loaded;
    const { attempt, session } = await this.repo.finalizeAttempt({
      sessionId: loaded.session.id,
      index: open.index,
      status: "timeout",
      submittedAnswer: null,
      canonicalAnswer: null,
      isCorrect: false,
      tier: null,
      distance: 0,
      idempotencyKey: crypto.randomUUID(),
      now,
    });
    return { ...loaded, session, attempts: replaceAttempt(loaded.attempts, attempt) };
  }

  private question(challenge: Challenge, index: number): Question {
    return challenge.questions[index]!.question;
  }

  private active(loaded: Loaded, attempt: Attempt): ActiveQuestion {
    return {
      index: attempt.index,
      deadlineAt: attempt.deadlineAt,
      question: publicQuestion(this.question(loaded.challenge, attempt.index)),
    };
  }

  private settled(loaded: Loaded, index: number): OpenQuestionResponse {
    const attempt = loaded.attempts.find((a) => a.index === index)!;
    return {
      state: "settled",
      attempt: this.reveal(loaded.challenge, attempt),
      session: this.view(loaded),
      serverNow: this.now().toISOString(),
    };
  }

  private view({ session, challenge, attempts }: Loaded): SessionView {
    const open = attempts.find((a) => a.status === "open");
    return {
      id: session.id,
      challenge: { number: challenge.number, date: challenge.date },
      status: session.status,
      currentIndex: session.currentIndex,
      totalDistance: session.totalDistance,
      attempts: attempts
        .filter((a) => a.status !== "open")
        .sort((a, b) => a.index - b.index)
        .map((a) => this.reveal(challenge, a)),
      active: open ? this.active({ session, challenge, attempts }, open) : null,
      serverNow: this.now().toISOString(),
    };
  }

  private reveal(challenge: Challenge, attempt: Attempt): RevealedAttempt {
    if (attempt.status === "open") throw new Error("An open question must never be revealed");
    const question = this.question(challenge, attempt.index);
    return {
      attemptId: attempt.id,
      index: attempt.index,
      prompt: question.prompt,
      status: attempt.status,
      submitted: attempt.submittedAnswer,
      canonical: attempt.canonicalAnswer,
      correct: attempt.isCorrect,
      tier: attempt.tier,
      distance: attempt.distance,
    };
  }
}

function replaceAttempt(attempts: Attempt[], next: Attempt): Attempt[] {
  return [...attempts.filter((a) => a.index !== next.index), next];
}

function publicQuestion(q: Question): PublicQuestion {
  return { prompt: q.prompt, kind: q.kind, board: q.board };
}
