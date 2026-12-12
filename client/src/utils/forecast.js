/**
 * Chart rows for history (solid lines) and projection (dashed lines).
 * The last real month is repeated in the projection series so the dashed
 * lines continue from where the solid ones end.
 */
export const toChartRows = ({ history, projection }) => {
  const rows = history.map((h) => ({ month: h.month, income: h.income, expense: h.expense }));
  const last = history.at(-1);
  if (last) rows[rows.length - 1] = { ...rows.at(-1), projIncome: last.income, projExpense: last.expense };
  for (const p of projection) rows.push({ month: p.month, projIncome: p.income, projExpense: p.expense });
  return rows;
};

/** Plain-language read on how much to trust a fitted trend, from its R². */
export const confidenceLabel = (r2) => {
  if (r2 >= 0.7) return { text: "steady", level: "good" };
  if (r2 >= 0.3) return { text: "somewhat irregular", level: "medium" };
  return { text: "very irregular", level: "low" };
};
