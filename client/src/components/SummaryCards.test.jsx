import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import SummaryCards from "./SummaryCards";
import { getDashboardData } from "../services/transactionService";

vi.mock("../services/transactionService", () => ({ getDashboardData: vi.fn() }));

describe("SummaryCards", () => {
  it("shows income, expenses, balance and savings rate formatted as INR", async () => {
    getDashboardData.mockResolvedValue({
      data: { data: { totalIncome: 100000, totalExpenses: 40000, balance: 60000, savingsRate: 60 } },
    });
    render(<SummaryCards refresh={false} />);

    expect(await screen.findByText("₹1,00,000")).toBeInTheDocument();
    expect(screen.getByText("₹40,000")).toBeInTheDocument();
    expect(screen.getByText("₹60,000")).toBeInTheDocument();
    expect(screen.getByText("60%")).toBeInTheDocument();
  });

  it("shows an error message when the request fails", async () => {
    getDashboardData.mockRejectedValue(new Error("network"));
    render(<SummaryCards refresh={false} />);

    expect(await screen.findByText("Failed to load summary data.")).toBeInTheDocument();
  });
});
