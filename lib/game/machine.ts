/** The client game flow as an explicit state machine. The server owns the score; this owns timing. */
export type GameState =
  | "LOADING"
  | "HOME"
  | "TITLE"
  | "READY"
  | "QUESTION_LOADING"
  | "QUESTION_ACTIVE"
  | "SUBMITTING"
  | "ANSWER_REVEAL"
  | "PIECE_MOVING"
  | "NEXT_QUESTION"
  | "RESULTS"
  | "ERROR";

export type GameEvent =
  | "NO_SESSION"
  | "NOT_PRESSED"
  | "SESSION_READY"
  | "SESSION_ACTIVE"
  | "SESSION_COMPLETE"
  | "OPEN_QUESTION"
  | "QUESTION_SHOWN"
  | "SUBMIT"
  | "SUBMIT_REJECTED"
  | "REVEAL"
  | "MOVE"
  | "SETTLED"
  | "FINISH"
  | "FAIL"
  | "RETRY";

const TRANSITIONS: Record<GameState, Partial<Record<GameEvent, GameState>>> = {
  LOADING: {
    NO_SESSION: "HOME",
    // Nobody pressed the button, so the title screen comes first.
    NOT_PRESSED: "TITLE",
    SESSION_READY: "READY",
    SESSION_ACTIVE: "QUESTION_ACTIVE",
    SESSION_COMPLETE: "RESULTS",
    FAIL: "ERROR",
  },
  HOME: {
    SESSION_READY: "READY",
    SESSION_ACTIVE: "QUESTION_ACTIVE",
    SESSION_COMPLETE: "RESULTS",
    FAIL: "ERROR",
  },
  TITLE: {},
  READY: { OPEN_QUESTION: "QUESTION_LOADING", FAIL: "ERROR" },
  // REVEAL: the server found that the question had already been decided, e.g. in another tab.
  QUESTION_LOADING: { QUESTION_SHOWN: "QUESTION_ACTIVE", REVEAL: "ANSWER_REVEAL", FAIL: "ERROR" },
  QUESTION_ACTIVE: { SUBMIT: "SUBMITTING", FAIL: "ERROR" },
  SUBMITTING: { REVEAL: "ANSWER_REVEAL", SUBMIT_REJECTED: "QUESTION_ACTIVE", FAIL: "ERROR" },
  ANSWER_REVEAL: { MOVE: "PIECE_MOVING", SETTLED: "NEXT_QUESTION" },
  PIECE_MOVING: { SETTLED: "NEXT_QUESTION" },
  NEXT_QUESTION: { OPEN_QUESTION: "QUESTION_LOADING", FINISH: "RESULTS" },
  RESULTS: {},
  ERROR: { RETRY: "LOADING" },
};

export function canTransition(state: GameState, event: GameEvent): boolean {
  return TRANSITIONS[state][event] !== undefined;
}

/** Events that make no sense in the current state are ignored, never applied out of order. */
export function transition(state: GameState, event: GameEvent): GameState {
  return TRANSITIONS[state][event] ?? state;
}
