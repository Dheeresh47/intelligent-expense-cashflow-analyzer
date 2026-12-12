import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import TransactionAnalytics from "./TransactionAnalytics";

describe("TransactionAnalytics", () => {
  it("shows empty states instead of blank charts when there is no data", () => {
    render(<TransactionAnalytics data={{ monthlyTrend: [], expenseByCategory: [] }} />);

    expect(screen.getByText("No expenses in this period.")).toBeInTheDocument();
    expect(screen.getByText("No transactions in this period.")).toBeInTheDocument();
  });
});
