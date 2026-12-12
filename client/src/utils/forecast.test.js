import { describe, it, expect } from "vitest";
import { toChartRows, confidenceLabel } from "./forecast";

describe("toChartRows", () => {
  const forecast = {
    history: [
      { month: "2026-04", income: 100, expense: 40, net: 60 },
      { month: "2026-05", income: 110, expense: 50, net: 60 },
    ],
    projection: [{ month: "2026-06", income: 120, expense: 60, net: 60 }],
  };

  it("keeps history as solid values and projection as separate series", () => {
    const rows = toChartRows(forecast);
    expect(rows[0]).toEqual({ month: "2026-04", income: 100, expense: 40 });
    expect(rows[2]).toEqual({ month: "2026-06", projIncome: 120, projExpense: 60 });
  });

  it("repeats the last real month in the projection series so the lines join", () => {
    expect(toChartRows(forecast)[1]).toEqual({ month: "2026-05", income: 110, expense: 50, projIncome: 110, projExpense: 50 });
  });
});

describe("confidenceLabel", () => {
  it("maps R² to plain words", () => {
    expect(confidenceLabel(0.95).level).toBe("good");
    expect(confidenceLabel(0.5).level).toBe("medium");
    expect(confidenceLabel(0.05).level).toBe("low");
  });
});
