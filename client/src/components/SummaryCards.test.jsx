import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import SummaryCards from "./SummaryCards";

const data = { totalIncome: 100000, totalExpenses: 40000, balance: 60000, savingsRate: 60 };

describe("SummaryCards", () => {
  it("shows income, expenses, balance and savings rate formatted as INR", () => {
    render(<SummaryCards data={data} />);

    expect(screen.getByText("₹1,00,000")).toBeInTheDocument();
    expect(screen.getByText("₹40,000")).toBeInTheDocument();
    expect(screen.getByText("₹60,000")).toBeInTheDocument();
    expect(screen.getByText("60%")).toBeInTheDocument();
  });

  it("styles a negative balance as a warning", () => {
    render(<SummaryCards data={{ ...data, totalIncome: 0, balance: -40000, savingsRate: 0 }} />);
    expect(screen.getByText("-₹40,000")).toHaveClass("text-danger");
  });
});
