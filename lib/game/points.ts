/** 4310 → "4,310". The same everywhere, so shared results never depend on the reader's locale. */
export const formatPoints = (points: number) => Math.round(points).toLocaleString("en-US");
