// Month helpers. Everything is UTC, matching MongoDB's $year/$month operators.

/** "2026-03" for a Date. */
export const monthKey = (date) => date.toISOString().slice(0, 7);

/** Shift a "YYYY-MM" key by `n` months (negative goes back). */
export const addMonths = (key, n) => {
  const [y, m] = key.split("-").map(Number);
  const index = y * 12 + (m - 1) + n;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
};

/** Every month key from `start` to `end`, inclusive. */
export const monthRange = (start, end) => {
  const keys = [];
  for (let k = start; k <= end; k = addMonths(k, 1)) keys.push(k);
  return keys;
};

export const round2 = (n) => Math.round(n * 100) / 100;
