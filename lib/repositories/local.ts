import { generatedName } from "@/lib/auth/names";
import { GameError } from "@/lib/game/errors";
import { challengeNumber } from "@/lib/game/daily";
import { rankByScore } from "@/lib/game/ranking";
import { CURRENT_SCORING_VERSION, QUESTIONS_PER_CHALLENGE } from "@/lib/scoring/config";
import { addDistance } from "@/lib/scoring/score";
import type { Question } from "@/types/content";
import type {
  Attempt,
  Challenge,
  FinalizeInput,
  GameRepository,
  PageRequest,
  Player,
  Session,
} from "./types";

type StoredAttempt = Attempt & { idempotencyKey: string | null };
type Store = {
  players: Record<string, Player>;
  sessions: Record<string, Session>;
  attempts: Record<string, StoredAttempt[]>;
  reports: { playerId: string; attemptId: string; text: string; createdAt: string }[];
  /** `${questionId}|${canonical}` → times given. */
  answerCounts: Record<string, number>;
};

const emptyStore = (): Store => ({
  players: {},
  sessions: {},
  attempts: {},
  reports: [],
  answerCounts: {},
});

/** Where the games are kept: a file on the server, or the browser's own storage. */
export type LocalStore = {
  /** Null when nothing has been saved yet. */
  read(): string | null;
  write(data: string): void;
  /** Keeps data that could not be read for inspection, so that it is not overwritten. */
  setAside(): void;
};
/**
 * Days whose questions were replaced after they had begun, and how often. Games on the old
 * questions stay in the store but no longer count, so that everyone can play the new ones.
 */
const REVISED: Record<string, number> = {
  "2026-12-27": 1,
  "2026-12-28": 1,
  "2026-12-29": 2,
  "2026-12-30": 1,
};
const idFor = (date: string) => `local-${date}${REVISED[date] ? `-r${REVISED[date]}` : ""}`;
const dateOf = (challengeId: string) =>
  challengeId.slice("local-".length, "local-0000-00-00".length);
const isCurrent = ({ challengeId }: Session) => challengeId === idFor(dateOf(challengeId));

type Schedule = (date: string) => Question[] | null | Promise<Question[] | null>;

/**
 * The credential-free adapter behind the local demo and the GitHub Pages build. State lives in
 * memory and, when a store is given, is mirrored there. Each mutation runs synchronously, which
 * makes it atomic within the single process this adapter is meant for.
 */
export class LocalRepository implements GameRepository {
  private store: Store = emptyStore();
  private canPersist = true;

  constructor(
    private readonly questionsFor: Schedule,
    private readonly saved: LocalStore | null = null,
  ) {
    if (!saved) return;
    try {
      const data = saved.read();
      if (data !== null) this.store = { ...emptyStore(), ...(JSON.parse(data) as Store) };
    } catch {
      try {
        saved.setAside();
      } catch {
        this.canPersist = false;
      }
    }
  }

  private save() {
    if (!this.saved || !this.canPersist) return;
    try {
      this.saved.write(JSON.stringify(this.store));
    } catch (error) {
      this.canPersist = false;
      console.warn("Games are not being saved; continuing in memory.", error);
    }
  }

  async challengeForDate(date: string): Promise<Challenge | null> {
    const questions = await this.questionsFor(date);
    if (!questions) return null;
    return {
      id: idFor(date),
      date,
      number: challengeNumber(date),
      scoringVersion: CURRENT_SCORING_VERSION,
      questions: questions.map((question) => ({ id: question.id, question })),
    };
  }

  async challengeById(id: string) {
    const challenge = await this.challengeForDate(dateOf(id));
    return challenge?.id === id ? challenge : null;
  }

  async ensurePlayer(id: string) {
    if (!this.store.players[id]) {
      this.store.players[id] = { id, displayName: generatedName(id) };
      this.save();
    }
    return { ...this.store.players[id] };
  }

  async renamePlayer(id: string, displayName: string) {
    this.store.players[id] = { id, displayName };
    this.save();
    return { id, displayName };
  }

  async startSession(playerId: string, challengeId: string, now: Date) {
    const existing = this.findOwn(playerId, challengeId);
    if (existing) return { ...existing };
    const session: Session = {
      id: crypto.randomUUID(),
      playerId,
      challengeId,
      status: "in_progress",
      currentIndex: 0,
      totalDistance: 0,
      startedAt: now.toISOString(),
      completedAt: null,
    };
    this.store.sessions[session.id] = session;
    this.store.attempts[session.id] = [];
    this.save();
    return { ...session };
  }

  private findOwn(playerId: string, challengeId: string) {
    return Object.values(this.store.sessions).find(
      (s) => s.playerId === playerId && s.challengeId === challengeId,
    );
  }

  async findSession(playerId: string, challengeId: string) {
    const session = this.findOwn(playerId, challengeId);
    return session ? { ...session } : null;
  }

  async sessionById(id: string) {
    const session = this.store.sessions[id];
    return session ? { ...session } : null;
  }

  async latestSession(playerId: string) {
    const own = Object.values(this.store.sessions).filter(
      (s) => s.playerId === playerId && isCurrent(s),
    );
    const latest = own.sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
    return latest ? { ...latest } : null;
  }

  async attempts(sessionId: string) {
    return (this.store.attempts[sessionId] ?? []).map((a) => ({ ...a }));
  }

  async openAttempt({
    sessionId,
    index,
    now,
    deadline,
  }: {
    sessionId: string;
    index: number;
    now: Date;
    deadline: Date;
  }) {
    const session = this.store.sessions[sessionId];
    const attempts = this.store.attempts[sessionId];
    if (!session || !attempts) throw new GameError("NOT_FOUND", "That game could not be found.");
    const existing = attempts.find((a) => a.index === index);
    if (existing) return { ...existing };
    if (session.status !== "in_progress" || session.currentIndex !== index) {
      throw new GameError("WRONG_QUESTION", "That question is not up yet.");
    }
    const attempt: StoredAttempt = {
      id: crypto.randomUUID(),
      sessionId,
      index,
      openedAt: now.toISOString(),
      deadlineAt: deadline.toISOString(),
      submittedAt: null,
      submittedAnswer: null,
      canonicalAnswer: null,
      isCorrect: false,
      tier: null,
      distance: 0,
      status: "open",
      idempotencyKey: null,
    };
    attempts.push(attempt);
    this.save();
    return { ...attempt };
  }

  async recordMiss({
    sessionId,
    index,
    submitted,
  }: {
    sessionId: string;
    index: number;
    submitted: string;
  }) {
    const attempt = this.store.attempts[sessionId]?.find((a) => a.index === index);
    if (attempt?.status !== "open") return;
    attempt.submittedAnswer = submitted;
    this.save();
  }

  async finalizeAttempt(input: FinalizeInput) {
    const session = this.store.sessions[input.sessionId];
    const attempt = this.store.attempts[input.sessionId]?.find((a) => a.index === input.index);
    if (!session || !attempt)
      throw new GameError("QUESTION_NOT_OPEN", "Open the question before answering it.");
    if (attempt.status !== "open")
      return { attempt: { ...attempt }, session: { ...session }, duplicate: true };

    Object.assign(attempt, {
      status: input.status,
      submittedAt: input.now.toISOString(),
      submittedAnswer: input.submittedAnswer ?? attempt.submittedAnswer,
      canonicalAnswer: input.canonicalAnswer,
      isCorrect: input.isCorrect,
      tier: input.tier,
      distance: input.distance,
      idempotencyKey: input.idempotencyKey,
    } satisfies Partial<StoredAttempt>);
    session.totalDistance = addDistance(session.totalDistance, input.distance);
    session.currentIndex = input.index + 1;
    if (session.currentIndex === QUESTIONS_PER_CHALLENGE) {
      session.status = "completed";
      session.completedAt = input.now.toISOString();
    }
    if (input.canonicalAnswer) {
      const challenge = await this.challengeById(session.challengeId);
      const key = `${challenge?.questions[input.index]?.id}|${input.canonicalAnswer}`;
      this.store.answerCounts[key] = (this.store.answerCounts[key] ?? 0) + 1;
    }
    this.save();
    return { attempt: { ...attempt }, session: { ...session }, duplicate: false };
  }

  private completed() {
    return Object.values(this.store.sessions).filter(
      (s) => s.status === "completed" && isCurrent(s),
    );
  }

  private nameOf(playerId: string) {
    return this.store.players[playerId]?.displayName ?? generatedName(playerId);
  }

  async history(playerId: string) {
    const sessions = this.completed().filter((s) => s.playerId === playerId);
    return {
      games: sessions.map((s) => {
        const date = dateOf(s.challengeId);
        return { date, number: challengeNumber(date), distance: s.totalDistance };
      }),
      tiers: sessions.flatMap((s) => (this.store.attempts[s.id] ?? []).map((a) => a.tier)),
    };
  }

  private rankedDay(challengeId: string) {
    return rankByScore(
      this.completed()
        .filter((s) => s.challengeId === challengeId)
        .map((s) => ({ session: s, displayName: this.nameOf(s.playerId) })),
      (r) => r.session.totalDistance,
      (r) => r.displayName,
    );
  }

  async dailyLeaderboard(challengeId: string, { limit, offset, viewerId }: PageRequest) {
    const ranked = this.rankedDay(challengeId);
    return {
      total: ranked.length,
      rows: ranked.slice(offset, offset + limit).map(({ rank, displayName, session }) => ({
        rank,
        displayName,
        distance: session.totalDistance,
        isYou: session.playerId === viewerId,
      })),
    };
  }

  async scoreCounts(challengeId: string) {
    const sessions = this.completed().filter((s) => s.challengeId === challengeId);
    return [...Map.groupBy(sessions, (s) => s.totalDistance)].map(([score, list]) => ({
      score,
      players: list.length,
    }));
  }

  async overallLeaderboard({ limit, offset, viewerId }: PageRequest) {
    const byPlayer = Map.groupBy(this.completed(), (s) => s.playerId);
    const rows = [...byPlayer].map(([playerId, sessions]) => {
      const totalDistance = sessions.reduce((sum, s) => sum + s.totalDistance, 0);
      return {
        displayName: this.nameOf(playerId),
        totalDistance,
        games: sessions.length,
        average: totalDistance / sessions.length,
        best: Math.max(...sessions.map((s) => s.totalDistance)),
        isYou: playerId === viewerId,
      };
    });
    const ranked = rankByScore(
      rows,
      (r) => r.totalDistance,
      (r) => r.displayName,
    );
    return { total: ranked.length, rows: ranked.slice(offset, offset + limit) };
  }

  async reportAnswer({
    playerId,
    attemptId,
    text,
    now,
  }: {
    playerId: string;
    attemptId: string;
    text: string;
    now: Date;
  }) {
    const owner = Object.entries(this.store.attempts).find(([, list]) =>
      list.some((a) => a.id === attemptId),
    );
    if (!owner || this.store.sessions[owner[0]]?.playerId !== playerId)
      throw new GameError("NOT_FOUND", "That answer could not be found.");
    const existing = this.store.reports.find((r) => r.attemptId === attemptId);
    if (existing) existing.text = text;
    else this.store.reports.push({ playerId, attemptId, text, createdAt: now.toISOString() });
    this.save();
  }
}
