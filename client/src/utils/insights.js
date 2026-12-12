import { formatCurrency } from "./format";

const pct = (n) => `${Math.round(n)}%`;
const label = (month) => new Date(`${month}-01`).toLocaleString("en-IN", { month: "short", year: "2-digit" });
const monthKey = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;

/**
 * Plain facts worked out from the overview data. These are fixed rules over the
 * user's own numbers (no AI, no prediction), so each line can be traced to data.
 * tone: "good" | "warn" | "info"
 */
export const buildInsights = (data, now = new Date()) => {
  const { totalIncome, totalExpenses, balance, savingsRate, expenseByCategory = [], monthlyTrend = [] } = data;
  const out = [];

  if (totalExpenses > 0 && expenseByCategory.length > 0) {
    const top = expenseByCategory.reduce((a, b) => (b.total > a.total ? b : a));
    out.push({
      id: "top-category",
      tone: "info",
      title: "Biggest spending category",
      text: `${top._id} is ${pct((top.total / totalExpenses) * 100)} of your expenses (${formatCurrency(top.total)}).`,
    });
  }

  if (totalIncome > 0) {
    out.push(
      balance < 0
        ? {
            id: "overspending",
            tone: "warn",
            title: "Spending more than you earn",
            text: `Expenses are ${formatCurrency(-balance)} above income in this period.`,
          }
        : {
            id: "savings",
            tone: "good",
            title: "Savings",
            text: `You kept ${savingsRate}% of your income (${formatCurrency(balance)}).`,
          }
    );
  } else if (totalExpenses > 0) {
    out.push({ id: "no-income", tone: "warn", title: "No income recorded", text: "Add income to see your savings rate." });
  }

  // Compare the last two COMPLETE months; the current month is still in progress.
  const complete = monthlyTrend.filter((m) => m.month < monthKey(now)).sort((a, b) => a.month.localeCompare(b.month));
  if (complete.length >= 2) {
    const prev = complete.at(-2);
    const last = complete.at(-1);
    if (prev.expense > 0) {
      const change = ((last.expense - prev.expense) / prev.expense) * 100;
      out.push(
        Math.abs(change) < 5
          ? { id: "mom", tone: "info", title: "Spending is steady", text: `${label(last.month)} spending is within 5% of ${label(prev.month)}.` }
          : {
              id: "mom",
              tone: change > 0 ? "warn" : "good",
              title: "Month-over-month spending",
              text: `Spending ${change > 0 ? "rose" : "fell"} ${pct(Math.abs(change))} from ${label(prev.month)} to ${label(last.month)}.`,
            }
      );
    }
  }

  return out;
};
