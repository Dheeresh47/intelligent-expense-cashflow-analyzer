import { describe, it, expect } from "vitest";
import { buildForecast, linearFit, MAX_MONTHS } from "../services/forecast.js";

const NOW = new Date("2026-06-15T12:00:00Z"); // current month is 2026-06, so 2026-05 is the last complete one

const series = (type, startMonth, totals) =>
  totals.map((total, i) => {
    const [y, m] = startMonth.split("-").map(Number);
    const index = y * 12 + (m - 1) + i;
    return { month: `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`, type, total };
  });

describe("linearFit", () => {
  it("recovers an exact line", () => {
    expect(linearFit([2, 4, 6, 8])).toMatchObject({ slope: 2, intercept: 2, r2: 1 });
  });

  it("treats a flat series as a perfect fit with no slope", () => {
    expect(linearFit([50, 50, 50])).toMatchObject({ slope: 0, intercept: 50, r2: 1 });
  });

  it("reports a low R² for zig-zag data", () => {
    expect(linearFit([100, 300, 100, 300, 100]).r2).toBeLessThan(0.1);
  });
});

describe("buildForecast", () => {
  it("projects a linear trend forward from the last complete month", () => {
    const rows = [
      ...series("income", "2026-01", [100, 110, 120, 130, 140]),
      ...series("expense", "2026-01", [50, 50, 50, 50, 50]),
    ];
    const f = buildForecast(rows, { now: NOW, horizon: 3 });

    expect(f.sufficient).toBe(true);
    expect(f.monthsUsed).toBe(5);
    expect(f.history.at(-1)).toEqual({ month: "2026-05", income: 140, expense: 50, net: 90 });
    expect(f.projection).toEqual([
      { month: "2026-06", income: 150, expense: 50, net: 100 },
      { month: "2026-07", income: 160, expense: 50, net: 110 },
      { month: "2026-08", income: 170, expense: 50, net: 120 },
    ]);
    expect(f.fit.income).toEqual({ slope: 10, r2: 1 });
    expect(f.fit.expense).toEqual({ slope: 0, r2: 1 });
  });

  it("ignores the partial current month", () => {
    const rows = [
      ...series("income", "2026-02", [100, 100, 100, 100]), // Feb..May
      { month: "2026-06", type: "income", total: 999999 },
    ];
    const f = buildForecast(rows, { now: NOW });
    expect(f.history.map((h) => h.month)).toEqual(["2026-02", "2026-03", "2026-04", "2026-05"]);
    expect(f.projection[0].income).toBe(100);
  });

  it("is not sufficient with fewer than three complete months", () => {
    const rows = series("income", "2026-04", [100, 100]); // Apr, May
    expect(buildForecast(rows, { now: NOW })).toMatchObject({ sufficient: false, monthsUsed: 2, projection: [] });
    expect(buildForecast([], { now: NOW })).toMatchObject({ sufficient: false, monthsUsed: 0, history: [] });
  });

  it("counts months with no transactions as zero", () => {
    const rows = [
      { month: "2026-01", type: "expense", total: 100 },
      { month: "2026-02", type: "expense", total: 100 },
      { month: "2026-05", type: "expense", total: 100 },
    ];
    const f = buildForecast(rows, { now: NOW });
    expect(f.history.map((h) => [h.month, h.expense])).toEqual([
      ["2026-01", 100], ["2026-02", 100], ["2026-03", 0], ["2026-04", 0], ["2026-05", 100],
    ]);
  });

  it("never projects a negative amount", () => {
    const rows = [
      ...series("income", "2026-01", [100, 100, 100, 100, 100]),
      ...series("expense", "2026-01", [50, 40, 30, 20, 10]), // heading below zero
    ];
    const f = buildForecast(rows, { now: NOW, horizon: 3 });
    expect(f.projection.map((p) => p.expense)).toEqual([0, 0, 0]);
    expect(f.projection.every((p) => p.income >= 0)).toBe(true);
  });

  it("rolls the projection over a year boundary", () => {
    const now = new Date("2027-01-10T00:00:00Z");
    const rows = series("income", "2026-09", [100, 100, 100, 100]); // Sep..Dec
    const f = buildForecast(rows, { now, horizon: 3 });
    expect(f.projection.map((p) => p.month)).toEqual(["2027-01", "2027-02", "2027-03"]);
  });

  it("fits only the most recent MAX_MONTHS months", () => {
    const rows = series("income", "2025-01", Array.from({ length: 17 }, (_, i) => 100 + i)); // 2025-01..2026-05
    const f = buildForecast(rows, { now: NOW });
    expect(f.history).toHaveLength(MAX_MONTHS);
    expect(f.history[0].month).toBe("2025-06");
    expect(f.history.at(-1).month).toBe("2026-05");
  });

  it("signals low confidence through R² for irregular data", () => {
    const rows = series("income", "2026-01", [100, 300, 100, 300, 100]);
    expect(buildForecast(rows, { now: NOW }).fit.income.r2).toBeLessThan(0.1);
  });

  it("rounds amounts to two decimals", () => {
    const rows = series("income", "2026-03", [100.005, 200.333, 333.337]);
    const f = buildForecast(rows, { now: NOW });
    for (const p of [...f.history, ...f.projection]) {
      expect(p.income).toBe(Math.round(p.income * 100) / 100);
    }
  });
});
