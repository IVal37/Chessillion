export const ERROR_STATUS = {
  BAD_REQUEST: 400,
  NOT_A_MOVE: 422,
  NOT_SIGNED_IN: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  NO_CHALLENGE: 404,
  WRONG_QUESTION: 409,
  QUESTION_NOT_OPEN: 409,
  TOO_EARLY: 409,
  RATE_LIMITED: 429,
  MISCONFIGURED: 503,
  UNAVAILABLE: 503,
} as const;
export type ErrorCode = keyof typeof ERROR_STATUS;

/** An expected failure with a stable code and a message that is safe to show to players. */
export class GameError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "GameError";
  }
  get status() {
    return ERROR_STATUS[this.code];
  }
}
