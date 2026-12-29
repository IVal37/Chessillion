/**
 * Stands in for the API on GitHub Pages, which cannot run a server. The same rules run here, in the
 * player's own browser, and games are saved there. Unlike a server, it cannot keep answers secret
 * or prove a score, so it never claims to rank anyone.
 */
import { z, ZodError } from "zod";
import rotation from "@/data/challenges/rotation.json";
import { ApiFailure, offline } from "@/lib/api/client";
import { displayNameSchema } from "@/lib/auth/names";
import {
  answerRequest,
  openQuestionRequest,
  pageRequest,
  reportRequest,
  resultsRequest,
  timeoutRequest,
} from "@/lib/game/contracts";
import { challengeNumber, rotationIndex } from "@/lib/game/daily";
import { GameError } from "@/lib/game/errors";
import { GameService } from "@/lib/game/service";
import { LocalRepository, type LocalStore } from "@/lib/repositories/local";
import type { Question } from "@/types/content";

const PLAYER_KEY = "chessillion:player";
const GAMES_KEY = "chessillion:games";
const PAGE_SIZE = 25;

/** Holds whatever the browser refuses to store, for as long as the page is open. */
const unsaved = new Map<string, string>();
const stored = {
  get(key: string): string | null {
    const kept = unsaved.get(key);
    if (kept !== undefined) return kept;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
      unsaved.delete(key);
    } catch {
      unsaved.set(key, value);
    }
  },
};
const games: LocalStore = {
  read: () => stored.get(GAMES_KEY),
  write: (data) => stored.set(GAMES_KEY, data),
  setAside: () => stored.set(`${GAMES_KEY}:unreadable`, stored.get(GAMES_KEY) ?? ""),
};

/** Each day is its own small file, so nobody downloads the whole bank. */
const days = new Map<number, Promise<Question[]>>();
function questionsFor(date: string): Promise<Question[]> | null {
  if (challengeNumber(date) < 1) return null;
  const slot = rotationIndex(date, rotation.length);
  let day = days.get(slot);
  if (!day) {
    day = fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/days/${slot}.json`).then(
      (r) => {
        if (!r.ok) throw new GameError("UNAVAILABLE", "This challenge could not be loaded.");
        return r.json() as Promise<Question[]>;
      },
      () => {
        throw offline();
      },
    );
    day.catch(() => days.delete(slot));
    days.set(slot, day);
  }
  return day;
}

async function handle(path: string, body: unknown): Promise<unknown> {
  const { pathname, searchParams } = new URL(path, "https://chessillion.invalid");
  const query = Object.fromEntries(searchParams);
  // Read afresh every time, because another tab may have played on.
  const repo = new LocalRepository(questionsFor, games);
  const service = new GameService(
    repo,
    () => new Date(),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const player = stored.get(PLAYER_KEY);
  const required = () => {
    if (!player) throw new GameError("NOT_SIGNED_IN", "Start a game from the home page first.");
    return player;
  };
  const board = async <T>(
    load: (page: {
      limit: number;
      offset: number;
      viewerId: string | null;
    }) => Promise<{ rows: T[]; total: number }>,
  ) => {
    const { page } = pageRequest.parse(query);
    const { rows, total } = await load({
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      viewerId: player,
    });
    return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), ranked: false };
  };

  switch (pathname) {
    case "/api/game/session":
      return { session: player ? await service.current(player) : null };
    case "/api/game/start": {
      const id = player ?? crypto.randomUUID();
      const session = await service.start(id);
      if (!player) stored.set(PLAYER_KEY, id);
      return session;
    }
    case "/api/game/question/open": {
      const { sessionId, index } = openQuestionRequest.parse(body);
      return service.openQuestion(required(), sessionId, index);
    }
    case "/api/game/answer":
      return service.answer(required(), answerRequest.parse(body));
    case "/api/game/timeout":
      return service.timeout(required(), timeoutRequest.parse(body));
    case "/api/game/results":
      return service.results(required(), resultsRequest.parse(query).date);
    case "/api/answers/report": {
      const { attemptId, text } = reportRequest.parse(body);
      await service.report(required(), attemptId, text);
      return { ok: true };
    }
    case "/api/leaderboard/daily": {
      const { id, number, date } = await service.todaysChallenge();
      return {
        ...(await board((page) => repo.dailyLeaderboard(id, page))),
        challenge: { number, date },
      };
    }
    case "/api/leaderboard/overall":
      return board((page) => repo.overallLeaderboard(page));
    case "/api/me": {
      if (!player) return { mode: "demo", player: null };
      const { displayName } = await repo.ensurePlayer(player);
      return { mode: "demo", player: { displayName, isGuest: true, email: null } };
    }
    case "/api/profile": {
      const { displayName } = z.object({ displayName: displayNameSchema }).parse(body);
      return repo.renamePlayer(required(), displayName);
    }
    case "/api/stats": {
      if (!player) return { stats: null };
      const { displayName } = await repo.ensurePlayer(player);
      return { stats: { ...(await service.stats(player)), displayName, ranked: false } };
    }
    default:
      throw new GameError("NOT_FOUND", "There is nothing here.");
  }
}

/** One request at a time across all tabs, so that two of them can never undo each other's work. */
export async function browserBackend(path: string, body: unknown): Promise<unknown> {
  const run = () => handle(path, body);
  try {
    return await (navigator.locks ? navigator.locks.request(GAMES_KEY, run) : run());
  } catch (error) {
    if (error instanceof ApiFailure) throw error;
    if (error instanceof GameError) throw new ApiFailure(error.code, error.message, error.status);
    if (error instanceof ZodError)
      throw new ApiFailure("BAD_REQUEST", error.issues[0]?.message ?? "Invalid request.", 400);
    console.error(error);
    throw new ApiFailure("UNAVAILABLE", "Something went wrong. Please try again.", 500);
  }
}
