import type { Category, MoveCondition, Tier } from "../../types/content";

/** "Canonical name | alias | alias". Typo tolerance and suffix handling are added at build time. */
export type AnswerLine = string;

export type OpeningSource =
  /** Every named opening family whose moves start with `prefix` (or with none of `not`). */
  | { kind: "families"; prefix?: string; not?: string[]; name?: RegExp }
  /** Every named variation of the given opening families. */
  | { kind: "variations"; family: string | string[]; shortNames: string[] }
  /** Everything the dataset calls a gambit or countergambit. */
  | { kind: "gambits"; prefix?: string; name?: RegExp }
  /** Every opening or variation whose own name matches. */
  | { kind: "named"; name: RegExp };

type Base = {
  id: string;
  /** Questions of the same family are spread out over the calendar. */
  family: string;
  category: Category;
  prompt: string;
  /** Pieces to show in a still picture, as in the first field of a FEN. */
  board?: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
};

export type AuthoredText = Base & {
  kind: "text";
  exact?: boolean;
  tiers: Partial<Record<Tier, AnswerLine[]>>;
  /** Adds unique surnames and reversed name order as aliases. */
  people?: boolean;
  /** Fills the long tail from the openings dataset; anything not listed in `tiers` gets `rest`. */
  openings?: { source: OpeningSource; rest: Tier };
  /** Further valid answers that nobody ranked. They become queens unless already listed. */
  tail?: string[];
  /** Extra unqualified names by answer key; the best-known owner keeps a shared one. */
  short?: Record<string, string[]>;
  rejects?: string[];
  /** Rejected only when no accepted answer goes by the same name. */
  guards?: string[];
};

export type AuthoredMove = Base & {
  kind: "move";
  /** A numbered move order such as "1. e4 e5 2. Nf3", or a small position. */
  position: { fen: string } | { line: string };
  rule:
    | { type: "any" }
    | { type: "condition"; condition: MoveCondition }
    /** Exactly the moves in `ranked`, or these ones ordered by how often they are played. */
    | { type: "listed"; moves?: string[] };
  /** Best known first, by SAN. Omit to use reference-game frequencies for `position.line`. */
  ranked?: string[];
};

export type AuthoredQuestion = AuthoredText | AuthoredMove;
