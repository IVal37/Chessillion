import "server-only";
import { createHash } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { safeTimeZone } from "@/lib/game/daily";
import { GameError } from "@/lib/game/errors";
import { GameService } from "@/lib/game/service";
import { fileRepository } from "@/lib/repositories/local-file";
import { SupabaseRepository } from "@/lib/repositories/supabase";
import type { GameRepository } from "@/lib/repositories/types";
import { serverConfig, type ServerConfig } from "./config";
import {
  DatabaseRateLimiter,
  MemoryRateLimiter,
  type RateLimit,
  type RateLimiter,
} from "./rate-limit";

const GUEST_COOKIE = "chessillion_guest";
const TEST_CLOCK_COOKIE = "chessillion_test_clock";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ONE_YEAR = 60 * 60 * 24 * 365;

type Shared = { repo: GameRepository; memoryLimiter: RateLimiter; sharedLimiter: RateLimiter };
// Route bundles may each get their own copy of this module, so the singletons live on globalThis.
const store = globalThis as typeof globalThis & { __chessillion?: Shared };

function shared(config: ServerConfig): Shared {
  if (store.__chessillion) return store.__chessillion;
  const memoryLimiter = new MemoryRateLimiter();
  if (config.mode === "demo") {
    store.__chessillion = {
      repo: fileRepository(config.dataFile),
      memoryLimiter,
      sharedLimiter: memoryLimiter,
    };
  } else {
    const admin = createClient(config.url, config.secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    store.__chessillion = {
      repo: new SupabaseRepository(admin),
      memoryLimiter,
      sharedLimiter: new DatabaseRateLimiter(admin),
    };
  }
  return store.__chessillion;
}

export type Identity = { id: string; isGuest: boolean; email: string | null };

export type GameContext = {
  mode: ServerConfig["mode"];
  /** Only a Supabase deployment has real, global rankings. */
  ranked: boolean;
  repo: GameRepository;
  service: GameService;
  now: () => Date;
  /** Who is asking, or null for a first-time visitor. */
  identity: () => Promise<Identity | null>;
  requirePlayer: () => Promise<Identity>;
  /** In demo mode, creates the local guest on demand. */
  ensurePlayer: () => Promise<Identity>;
  limit: (limit: RateLimit, subject: string, scope?: "instance" | "shared") => Promise<void>;
  clientAddress: () => Promise<string>;
};

export async function serverSupabase(config: Extract<ServerConfig, { mode: "supabase" }>) {
  const jar = await cookies();
  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (items) => {
        try {
          for (const { name, value, options } of items) jar.set(name, value, options);
        } catch {
          // Server Components cannot set cookies. The next API call refreshes the session instead.
        }
      },
    },
  });
}

/** End-to-end tests may shift the server clock for their own browser, only when explicitly enabled. */
async function clock(config: ServerConfig): Promise<() => Date> {
  if (config.mode !== "demo" || !config.allowTestClock) return () => new Date();
  const offset = Number((await cookies()).get(TEST_CLOCK_COOKIE)?.value ?? 0);
  return () => new Date(Date.now() + (Number.isFinite(offset) ? offset : 0));
}

export async function gameContext(): Promise<GameContext> {
  const config = serverConfig();
  const { repo, memoryLimiter, sharedLimiter } = shared(config);
  const now = await clock(config);
  const timeZone = safeTimeZone((await headers()).get("x-time-zone"));

  const identity = async (): Promise<Identity | null> => {
    if (config.mode === "demo") {
      const id = (await cookies()).get(GUEST_COOKIE)?.value;
      return id && UUID.test(id) ? { id, isGuest: true, email: null } : null;
    }
    const { data, error } = await (await serverSupabase(config)).auth.getClaims();
    if (error || !data) return null;
    const { sub, email, is_anonymous } = data.claims;
    return { id: sub, isGuest: is_anonymous === true, email: email || null };
  };

  const requirePlayer = async () => {
    const who = await identity();
    if (!who)
      throw new GameError(
        "NOT_SIGNED_IN",
        "Your session has expired. Start again from the home page.",
      );
    return who;
  };

  const ensurePlayer = async () => {
    const who = await identity();
    if (who) return who;
    // Supabase sessions are created in the browser, so its per-address limits see the real visitor.
    if (config.mode !== "demo") return requirePlayer();
    const id = crypto.randomUUID();
    (await cookies()).set(GUEST_COOKIE, id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: ONE_YEAR,
    });
    return { id, isGuest: true, email: null };
  };

  return {
    mode: config.mode,
    ranked: config.mode === "supabase",
    repo,
    service: new GameService(repo, now, timeZone),
    now,
    identity,
    requirePlayer,
    ensurePlayer,
    limit: async (limit, subject, scope = "instance") => {
      const allowed =
        (await memoryLimiter.allow(limit, subject)) &&
        (scope === "instance" ||
          sharedLimiter === memoryLimiter ||
          (await sharedLimiter.allow(limit, subject)));
      if (!allowed)
        throw new GameError(
          "RATE_LIMITED",
          "Too many requests. Please wait a moment.",
          limit.windowSeconds,
        );
    },
    clientAddress: async () => {
      const forwarded = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
      // Only a hash is ever stored.
      return createHash("sha256").update(`chessillion:${forwarded}`).digest("hex").slice(0, 32);
    },
  };
}
