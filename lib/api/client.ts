import type { ApiError } from "@/lib/game/contracts";

export class ApiFailure extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
  /** The server never decided, so repeating the same request is safe and worthwhile. */
  get transient() {
    return this.status === 0 || this.status >= 500;
  }
}

export const offline = () =>
  new ApiFailure("OFFLINE", "You seem to be offline. Check your connection and try again.", 0);
const REQUEST_TIMEOUT_MS = 10_000;
const BACKOFF_MS = [400, 1_000, 2_000];

/** The GitHub Pages build has no server, so its requests are answered inside the browser. */
async function inBrowser<T>(path: string, body: unknown): Promise<T> {
  const backend = await import("@/lib/browser/backend").catch(() => {
    throw offline();
  });
  return (await backend.browserBackend(path, body)) as T;
}

async function once<T>(path: string, body: unknown): Promise<T> {
  if (process.env.NEXT_PUBLIC_STATIC === "1") return inBrowser<T>(path, body);
  let response: Response;
  try {
    response = await fetch(path, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        // The server decides which day it is, but needs to know where.
        "X-Time-Zone": Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw offline();
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (data as ApiError | null)?.error;
    throw new ApiFailure(
      error?.code ?? "UNAVAILABLE",
      error?.message ?? "Something went wrong. Please try again.",
      response.status,
    );
  }
  return data as T;
}

/** Every write in this API is idempotent, so transient failures are retried automatically. */
export async function api<T>(path: string, body?: unknown): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await once<T>(path, body);
    } catch (error) {
      const delay = BACKOFF_MS[attempt];
      if (
        !(error instanceof ApiFailure) ||
        !error.transient ||
        error.code === "MISCONFIGURED" ||
        delay === undefined
      )
        throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

export const messageOf = (error: unknown) =>
  error instanceof ApiFailure ? error.message : "Something went wrong. Please try again.";
