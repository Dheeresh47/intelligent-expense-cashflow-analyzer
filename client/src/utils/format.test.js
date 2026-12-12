import { describe, it, expect } from "vitest";
import { formatCurrency, formatExact, today } from "./format";

describe("format", () => {
  it("uses Indian digit grouping", () => {
    expect(formatCurrency(100000)).toBe("₹1,00,000");
    expect(formatCurrency(0)).toBe("₹0");
  });

  it("keeps paise for exact amounts", () => {
    expect(formatExact(250.5)).toBe("₹250.50");
  });

  it("returns today's date as YYYY-MM-DD", () => {
    expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
