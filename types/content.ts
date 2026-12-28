import { z } from "zod";

/** Rarity is a chess piece: a pawn is what most people say, a king is what almost nobody does. */
export const TIERS = ["pawn", "knight", "bishop", "rook", "queen", "king"] as const;
export const tierSchema = z.enum(TIERS);
export type Tier = z.infer<typeof tierSchema>;

export const CATEGORIES = ["trivia", "openings", "knowledge", "position", "move"] as const;
export const categorySchema = z.enum(CATEGORIES);
export type Category = z.infer<typeof categorySchema>;

export const raritySourceSchema = z.enum(["curated", "database", "players"]);
export type RaritySource = z.infer<typeof raritySourceSchema>;

export const acceptedAnswerSchema = z.object({
  /** Normalised text for text questions, UCI for move questions. Unique per question. */
  key: z.string().min(1),
  /** What the player sees: the canonical name, or the move in SAN. */
  canonical: z.string().min(1),
  aliases: z.array(z.string()),
  tier: tierSchema,
  source: raritySourceSchema,
  /** Share of the reference population, 0..1. Null whenever rarity is an editorial judgement. */
  frequency: z.number().min(0).max(1).nullable(),
  /** Raw occurrences behind `frequency`. */
  count: z.number().int().min(0).nullable(),
});
export type AcceptedAnswer = z.infer<typeof acceptedAnswerSchema>;

export const datasetSchema = z.object({
  name: z.string(),
  /** Short label shown to players next to a percentage. */
  label: z.string(),
  url: z.string(),
  license: z.string(),
  filters: z.record(z.string(), z.string()),
  totalGames: z.number().int().positive(),
  /** True only when every move played in the reference games is counted. */
  complete: z.boolean(),
  snapshotDate: z.string(),
});
export type Dataset = z.infer<typeof datasetSchema>;

const squareSchema = z.string().regex(/^[a-h][1-8]$/);
export const pieceLetterSchema = z.enum(["p", "n", "b", "r", "q", "k"]);

export const conditionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("check") }),
  z.object({ type: z.literal("checkmate") }),
  z.object({ type: z.literal("capture") }),
  z.object({ type: z.literal("promotion") }),
  z.object({ type: z.literal("attacks"), square: squareSchema }),
  z.object({ type: z.literal("fork"), minTargets: z.number().int().min(2) }),
  z.object({ type: z.literal("escapesCheck") }),
  z.object({ type: z.literal("movesPiece"), pieces: z.array(pieceLetterSchema).min(1) }),
  z.object({ type: z.literal("defends"), square: squareSchema }),
  z.object({ type: z.literal("pinOrSkewer") }),
  z.object({ type: z.literal("threatensMate") }),
  z.object({ type: z.literal("stopsMate") }),
]);
export type MoveCondition = z.infer<typeof conditionSchema>;

export const engineScoreSchema = z.object({
  /** Centipawns from the side to move's point of view. */
  cp: z.number().nullable(),
  /** Mate distance: positive when the side to move mates, negative when it gets mated. */
  mate: z.number().nullable(),
});
export type EngineScore = z.infer<typeof engineScoreSchema>;

export const moveValidationSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("CONDITION"), condition: conditionSchema }),
  z.object({ mode: z.literal("ANY_LEGAL_MOVE") }),
  /** Hand-picked: the answer list itself decides. */
  z.object({ mode: z.literal("LISTED_MOVES") }),
  z.object({
    mode: z.literal("QUALITY_FILTERED_MOVE"),
    maxLossCp: z.number().positive(),
    engine: z.object({ name: z.string(), depth: z.number().int().positive() }),
    /** Evaluation of every legal move, keyed by UCI. */
    evaluations: z.record(z.string(), engineScoreSchema),
  }),
]);
export type MoveValidation = z.infer<typeof moveValidationSchema>;

const questionBase = {
  id: z.string().regex(/^[a-z0-9-]+$/),
  version: z.number().int().positive(),
  category: categorySchema,
  prompt: z.string().min(8),
  /** Pieces to show in a still picture beside the question: the first field of a FEN. */
  board: z
    .string()
    .regex(/^([1-8KQRBNPkqrbnp]+\/){7}[1-8KQRBNPkqrbnp]+$/)
    .nullable(),
  difficulty: z.number().int().min(1).max(5),
  answers: z.array(acceptedAnswerSchema).min(1),
  dataset: datasetSchema.nullable(),
};

export const textQuestionSchema = z.object({
  ...questionBase,
  kind: z.literal("text"),
  /** Disables typo tolerance, e.g. where "d4" and "d5" are different answers. */
  exact: z.boolean(),
  /** Tempting wrong or ambiguous answers that must never be accepted as a typo. */
  rejects: z.array(z.string()),
});
export type TextQuestion = z.infer<typeof textQuestionSchema>;

export const moveQuestionSchema = z.object({
  ...questionBase,
  kind: z.literal("move"),
  fen: z.string(),
  validation: moveValidationSchema,
});
export type MoveQuestion = z.infer<typeof moveQuestionSchema>;

export const questionSchema = z.discriminatedUnion("kind", [
  textQuestionSchema,
  moveQuestionSchema,
]);
export type Question = z.infer<typeof questionSchema>;

export const bankSchema = z.object({ questions: z.array(questionSchema) });

export const rotationSchema = z.array(
  z.object({ slot: z.number().int().min(1), questionIds: z.array(z.string()).length(5) }),
);
export type Rotation = z.infer<typeof rotationSchema>;
