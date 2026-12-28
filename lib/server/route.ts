import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { GameError } from "@/lib/game/errors";
import { gameContext, type GameContext } from "./context";

/** Player-specific responses must never be stored by a shared cache. */
const PRIVATE = { "Cache-Control": "private, no-store" };

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof GameError) {
    const headers: Record<string, string> = { ...PRIVATE };
    if (error.retryAfterSeconds) headers["Retry-After"] = String(error.retryAfterSeconds);
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status, headers },
    );
  }
  if (error instanceof z.ZodError) {
    const message = error.issues[0]?.message ?? "Invalid request.";
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message } },
      { status: 400, headers: PRIVATE },
    );
  }
  console.error(error);
  return NextResponse.json(
    {
      error: {
        code: "UNAVAILABLE",
        message: "Something went wrong on our side. Please try again.",
      },
    },
    { status: 503, headers: PRIVATE },
  );
}

/** Rejects cross-site writes. Browsers always send Origin on a cross-origin POST. */
function assertSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && new URL(origin).host !== host)
    throw new GameError("FORBIDDEN", "Cross-site requests are not allowed.");
}

type Options<Body> = { body?: z.ZodType<Body> };

/** Wraps a route handler with validation, same-origin checks, private caching and typed errors. */
export function route<Body = undefined>(
  options: Options<Body>,
  handler: (
    context: GameContext,
    input: { body: Body; query: Record<string, string> },
  ) => Promise<unknown>,
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    try {
      if (request.method !== "GET") assertSameOrigin(request);
      let body = undefined as Body;
      if (options.body) {
        const json: unknown = await request.json().catch(() => {
          throw new GameError("BAD_REQUEST", "The request body must be JSON.");
        });
        body = options.body.parse(json);
      }
      const query = Object.fromEntries(request.nextUrl.searchParams);
      const result = await handler(await gameContext(), { body, query });
      return NextResponse.json(result ?? { ok: true }, {
        headers: PRIVATE,
      });
    } catch (error) {
      return errorResponse(error);
    }
  };
}
