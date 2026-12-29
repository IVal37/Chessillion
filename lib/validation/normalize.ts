const LETTER_FOLDS: Record<string, string> = {
  ø: "o",
  ł: "l",
  đ: "d",
  ð: "d",
  þ: "th",
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ı: "i",
};

const SPELLING_FOLDS: Record<string, string> = {
  defence: "defense",
  defences: "defenses",
  centre: "center",
  countergambit: "counter gambit",
  counterattack: "counter attack",
};

/**
 * Canonical form used for every comparison: lower case, unaccented, punctuation removed, single
 * spaces, American spelling, no leading article.
 */
export function normalizeAnswer(raw: string): string {
  const folded = raw
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[øłđðþßæœı]/g, (c) => LETTER_FOLDS[c] ?? c)
    .replace(/&/g, " and ")
    .replace(/['’‘`´ʼ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  const words = folded
    .split(" ")
    .filter(Boolean)
    .map((w) => (Object.hasOwn(SPELLING_FOLDS, w) ? SPELLING_FOLDS[w]! : w));
  if (words.length > 1 && (words[0] === "the" || words[0] === "a" || words[0] === "an"))
    words.shift();
  return words.join(" ");
}

/**
 * Roughly how a normalized name sounds, so that a player who has only heard it can still write it:
 * "kapablanka", "nimzovich" and "filidor" come out the same as the real spellings.
 */
export function soundOf(name: string): string {
  return name
    .replace(/tsch|tch|tsh|cz/g, "ch")
    .replace(/sch/g, "sh")
    .replace(/ph/g, "f")
    .replace(/([gkrt])h/g, "$1")
    .replace(/ck|qu?/g, "k")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/c(?!h)/g, "k")
    .replace(/x/g, "ks")
    .replace(/w/g, "v")
    .replace(/z/g, "s")
    .replace(/[yj]/g, "i")
    .replace(/ie|ei|ee|ea/g, "i")
    .replace(/ou|oo/g, "u")
    .replace(/(.)\1+/g, "$1");
}

/** Damerau–Levenshtein (adjacent transpositions), abandoning early once `max` is exceeded. */
export function editDistance(a: string, b: string, max = Infinity): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let beforePrevious: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, beforePrevious[j - 2]! + 1);
      }
      current.push(value);
      rowMin = Math.min(rowMin, value);
    }
    if (rowMin > max) return max + 1;
    beforePrevious = previous;
    previous = current;
  }
  return previous[b.length]!;
}
