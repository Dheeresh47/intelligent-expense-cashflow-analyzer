import { addMonths, monthKey, monthRange, round2 } from "../utils/months.js";

/** Complete months needed before a trend is worth drawing. */
export const MIN_MONTHS = 3;
/** Most recent complete months used to fit the trend. */
export const MAX_MONTHS = 12;

/**
 * Ordinary least squares line y = intercept + slope * x over x = 0..n-1,
 * plus R² (how much of the month-to-month variation the line explains;
 * 1 is a perfect fit, near 0 means the trend tells you very little).
 */
export const linearFit = (ys) => {
  const n = ys.length;
  const xMean = (n - 1) / 2;
  const yMean = ys.reduce((s, y) => s + y, 0) / n;

  let sxy = 0;
  let sxx = 0;
  ys.forEach((y, x) => {
    sxy += (x - xMean) * (y - yMean);
    sxx += (x - xMean) ** 2;
  });

  const slope = sxx === 0 ? 0 : sxy / sxx;
  const intercept = yMean - slope * xMean;

  const ssTotal = ys.reduce((s, y) => s + (y - yMean) ** 2, 0);
  const ssResidual = ys.reduce((s, y, x) => s + (y - (intercept + slope * x)) ** 2, 0);
  const r2 = ssTotal === 0 ? 1 : 1 - ssResidual / ssTotal; // a perfectly flat series is fitted exactly

  return { slope, intercept, r2 };
};

/**
 * Cashflow history and a simple projection.
 *
 * - Uses only COMPLETE months (the current month is partial and would drag
 *   the trend down), at most the last MAX_MONTHS.
 * - Months with no transactions between the first and last month count as zero.
 * - Income and expenses are projected separately with a linear trend, and never
 *   below zero; net = income - expenses.
 * - This is an extrapolation of past behaviour, not a prediction of events.
 *
 * @param {{month: string, type: "income"|"expense", total: number}[]} rows monthly totals ("YYYY-MM")
 * @param {{now?: Date, horizon?: number}} options
 */
export const buildForecast = (rows, { now = new Date(), horizon = 3 } = {}) => {
  const current = monthKey(now);

  const byMonth = new Map();
  for (const { month, type, total } of rows) {
    if (month >= current) continue; // complete months only
    const entry = byMonth.get(month) ?? { income: 0, expense: 0 };
    entry[type] += total;
    byMonth.set(month, entry);
  }

  const keys = [...byMonth.keys()].sort();
  if (keys.length === 0) {
    return { sufficient: false, monthsUsed: 0, minMonths: MIN_MONTHS, history: [], projection: [] };
  }

  const lastComplete = addMonths(current, -1);
  const firstKey = keys[0] > addMonths(lastComplete, -(MAX_MONTHS - 1)) ? keys[0] : addMonths(lastComplete, -(MAX_MONTHS - 1));
  const history = monthRange(firstKey, lastComplete).map((month) => {
    const { income = 0, expense = 0 } = byMonth.get(month) ?? {};
    return { month, income: round2(income), expense: round2(expense), net: round2(income - expense) };
  });

  if (history.length < MIN_MONTHS) {
    return { sufficient: false, monthsUsed: history.length, minMonths: MIN_MONTHS, history, projection: [] };
  }

  const incomeFit = linearFit(history.map((h) => h.income));
  const expenseFit = linearFit(history.map((h) => h.expense));
  const n = history.length;

  const projection = Array.from({ length: horizon }, (_, i) => {
    const x = n + i; // the month after the last complete one is x = n
    const income = Math.max(0, incomeFit.intercept + incomeFit.slope * x);
    const expense = Math.max(0, expenseFit.intercept + expenseFit.slope * x);
    return {
      month: addMonths(lastComplete, i + 1),
      income: round2(income),
      expense: round2(expense),
      net: round2(income - expense),
    };
  });

  return {
    sufficient: true,
    monthsUsed: n,
    minMonths: MIN_MONTHS,
    method: "linear-regression",
    fit: {
      income: { slope: round2(incomeFit.slope), r2: round2(incomeFit.r2) },
      expense: { slope: round2(expenseFit.slope), r2: round2(expenseFit.r2) },
    },
    history,
    projection,
  };
};
