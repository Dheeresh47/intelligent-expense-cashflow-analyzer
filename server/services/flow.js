import { round2 } from "../utils/months.js";

/** Most category nodes shown per side; the smallest are merged into "Other". */
export const MAX_NODES = 8;
export const OTHER_ID = "__other__";

/** Keep the largest categories and merge the rest into one "Other" row. */
const collapse = (rows) => {
  const sorted = [...rows].sort((a, b) => b.total - a.total);
  if (sorted.length <= MAX_NODES) return sorted;
  const kept = sorted.slice(0, MAX_NODES - 1);
  const rest = sorted.slice(MAX_NODES - 1);
  return [...kept, { category: OTHER_ID, total: rest.reduce((s, r) => s + r.total, 0), grouped: rest.length }];
};

/**
 * Build Sankey data for money flowing through the user's finances:
 *
 *   income categories -> Cashflow -> expense categories
 *                                 -> Saved          (when income > expenses)
 *   Shortfall ---------> Cashflow                    (when expenses > income)
 *
 * Every node's inflow equals its outflow, so the diagram balances.
 * Links reference nodes by id; zero-value links are omitted.
 *
 * @param {{category: string, total: number}[]} income
 * @param {{category: string, total: number}[]} expense
 */
export const buildFlow = (income, expense) => {
  const totalIncome = round2(income.reduce((s, r) => s + r.total, 0));
  const totalExpenses = round2(expense.reduce((s, r) => s + r.total, 0));
  const balance = round2(totalIncome - totalExpenses);

  if (totalIncome === 0 && totalExpenses === 0) {
    return { nodes: [], links: [], totalIncome, totalExpenses, balance };
  }

  const nodes = [];
  const links = [];
  const link = (source, target, value) => {
    if (value > 0) links.push({ source, target, value: round2(value) });
  };

  nodes.push({ id: "hub", kind: "hub", name: "Cashflow", value: Math.max(totalIncome, totalExpenses) });

  for (const row of collapse(income)) {
    const other = row.category === OTHER_ID;
    const id = `in:${row.category}`;
    nodes.push({
      id, kind: "income", name: other ? `Other (${row.grouped})` : row.category,
      value: round2(row.total), ...(other && { grouped: row.grouped }),
    });
    link(id, "hub", row.total);
  }

  if (balance < 0) {
    nodes.push({ id: "deficit", kind: "deficit", name: "Shortfall", value: -balance });
    link("deficit", "hub", -balance);
  }

  for (const row of collapse(expense)) {
    const other = row.category === OTHER_ID;
    const id = `out:${row.category}`;
    nodes.push({
      id, kind: "expense", name: other ? `Other (${row.grouped})` : row.category,
      value: round2(row.total), ...(other && { grouped: row.grouped }),
    });
    link("hub", id, row.total);
  }

  if (balance > 0) {
    nodes.push({ id: "savings", kind: "savings", name: "Saved", value: balance });
    link("hub", "savings", balance);
  }

  return { nodes, links, totalIncome, totalExpenses, balance };
};
