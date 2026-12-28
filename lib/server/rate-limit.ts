import type { Database } from "@/lib/repositories/supabase";

export type RateLimit = { name: string; limit: number; windowSeconds: number };

export const LIMITS = {
  /** Per address. Starting a game is what makes an anonymous identity worth creating. */
  start: { name: "start", limit: 30, windowSeconds: 3600 },
  play: { name: "play", limit: 90, windowSeconds: 60 },
  read: { name: "read", limit: 120, windowSeconds: 60 },
  report: { name: "report", limit: 10, windowSeconds: 3600 },
  rename: { name: "rename", limit: 10, windowSeconds: 3600 },
} satisfies Record<string, RateLimit>;

export interface RateLimiter {
  allow(limit: RateLimit, subject: string): Promise<boolean>;
}

/** Per-process counter: enough for local play, and a cheap first line of defence in production. */
export class MemoryRateLimiter implements RateLimiter {
  private windows = new Map<string, { start: number; hits: number }>();
  constructor(private readonly now: () => number = Date.now) {}

  async allow({ name, limit, windowSeconds }: RateLimit, subject: string) {
    const key = `${name}:${subject}`;
    const now = this.now();
    if (this.windows.size > 10_000) {
      for (const [k, w] of this.windows) if (now - w.start > 3_600_000) this.windows.delete(k);
    }
    const current = this.windows.get(key);
    if (!current || now - current.start >= windowSeconds * 1000) {
      this.windows.set(key, { start: now, hits: 1 });
      return true;
    }
    current.hits++;
    return current.hits <= limit;
  }
}

/** Shared across serverless instances. Used for the actions that are worth abusing. */
export class DatabaseRateLimiter implements RateLimiter {
  constructor(private readonly db: Database) {}
  async allow({ name, limit, windowSeconds }: RateLimit, subject: string) {
    const { data, error } = await this.db.rpc("consume_rate_limit", {
      p_key: `${name}:${subject}`,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) {
      console.error("Rate limiter unavailable", error.message);
      return true;
    }
    return data === true;
  }
}
