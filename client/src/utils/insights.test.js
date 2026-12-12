import { describe, it, expect } from "vitest";
import { buildInsights } from "./insights";

const NOW = new Date("2026-06-15T12:00:00Z");
const base = {
  totalIncome: 1000, totalExpenses: 600, balance: 400, savingsRate: 40,
  expenseByCategory: [{ _id: "Rent", total: 400 }, { _id: "Food", total: 200 }],
  monthlyTrend: [],
};
const ids = (d, now = NOW) => buildInsights(d, now).map((i) => i.id);

describe("buildInsights", () => {
  it("names the biggest category and its share of expenses", () => {
    const top = buildInsights(base, NOW).find((i) => i.id === "top-category");
    expect(top.text).toBe("Rent is 67% of your expenses (₹400).");
  });

  it("reports the savings rate when income exceeds expenses", () => {
    const s = buildInsights(base, NOW).find((i) => i.id === "savings");
    expect(s).toMatchObject({ tone: "good", text: "You kept 40% of your income (₹400)." });
  });

  it("warns when expenses exceed income", () => {
    const o = buildInsights({ ...base, totalIncome: 500, balance: -100, savingsRate: -20 }, NOW).find((i) => i.id === "overspending");
    expect(o).toMatchObject({ tone: "warn", text: "Expenses are ₹100 above income in this period." });
  });

  it("asks for income when there is only spending", () => {
    expect(ids({ ...base, totalIncome: 0, balance: -600 })).toContain("no-income");
  });

  it("compares the last two complete months, ignoring the current partial one", () => {
    const trend = [
      { month: "2026-04", income: 0, expense: 100 },
      { month: "2026-05", income: 0, expense: 150 },
      { month: "2026-06", income: 0, expense: 5 }, // current month, partial
    ];
    const m = buildInsights({ ...base, monthlyTrend: trend }, NOW).find((i) => i.id === "mom");
    expect(m).toMatchObject({ tone: "warn" });
    expect(m.text).toContain("rose 50%");
  });

  it("says spending fell, and calls small changes steady", () => {
    const fell = [{ month: "2026-04", expense: 200 }, { month: "2026-05", expense: 100 }];
    expect(buildInsights({ ...base, monthlyTrend: fell }, NOW).find((i) => i.id === "mom")).toMatchObject({ tone: "good" });
    const flat = [{ month: "2026-04", expense: 100 }, { month: "2026-05", expense: 102 }];
    expect(buildInsights({ ...base, monthlyTrend: flat }, NOW).find((i) => i.id === "mom").title).toBe("Spending is steady");
  });

  it("returns nothing for an empty period", () => {
    expect(buildInsights({ totalIncome: 0, totalExpenses: 0, balance: 0, savingsRate: 0, expenseByCategory: [], monthlyTrend: [] }, NOW)).toEqual([]);
  });
});
