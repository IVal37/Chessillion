/** Competition ranking: equal scores share a rank and the next one skips ahead (1, 2, 2, 4). */
export function rankByScore<T>(
  rows: T[],
  score: (row: T) => number,
  name: (row: T) => string,
): (T & { rank: number })[] {
  const sorted = rows.toSorted((a, b) => score(b) - score(a) || name(a).localeCompare(name(b)));
  let rank = 0;
  return sorted.map((row, i) => {
    if (i === 0 || score(row) !== score(sorted[i - 1]!)) rank = i + 1;
    return { ...row, rank };
  });
}
