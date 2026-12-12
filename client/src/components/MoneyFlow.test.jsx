import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MoneyFlow from "./MoneyFlow";
import { getMoneyFlow, getCategoryTrend } from "../services/transactionService";

vi.mock("../services/transactionService", () => ({ getMoneyFlow: vi.fn(), getCategoryTrend: vi.fn() }));

const flow = {
  totalIncome: 1000, totalExpenses: 600, balance: 400,
  nodes: [
    { id: "hub", kind: "hub", name: "Cashflow", value: 1000 },
    { id: "in:Salary", kind: "income", name: "Salary", value: 1000 },
    { id: "out:Food", kind: "expense", name: "Food", value: 350 },
    { id: "out:__other__", kind: "expense", name: "Other (3)", value: 250, grouped: 3 },
    { id: "savings", kind: "savings", name: "Saved", value: 400 },
  ],
  links: [
    { source: "in:Salary", target: "hub", value: 1000 },
    { source: "hub", target: "out:Food", value: 350 },
    { source: "hub", target: "out:__other__", value: 250 },
    { source: "hub", target: "savings", value: 400 },
  ],
};
const trend = { category: "Food", type: "expense", total: 350, count: 7, average: 50, monthly: [{ month: "2026-01", total: 350 }] };

beforeEach(() => {
  vi.clearAllMocks();
  getMoneyFlow.mockResolvedValue({ data: { data: flow } });
  getCategoryTrend.mockResolvedValue({ data: { data: trend } });
});

describe("MoneyFlow", () => {
  it("lists drillable categories but not savings, the hub or merged 'Other'", async () => {
    render(<MoneyFlow range="all" refreshKey={0} onViewTransactions={() => {}} />);

    const group = await screen.findByRole("group", { name: "Categories" });
    expect(group).toHaveTextContent("Salary · ₹1,000");
    expect(group).toHaveTextContent("Food · ₹350");
    expect(group).not.toHaveTextContent("Other");
    expect(group).not.toHaveTextContent("Saved");
  });

  it("requests the flow for the selected range", async () => {
    render(<MoneyFlow range="3" refreshKey={0} onViewTransactions={() => {}} />);
    await screen.findByRole("group", { name: "Categories" });
    expect(getMoneyFlow).toHaveBeenCalledWith("3");
  });

  it("drills into a category to show how it changes over time", async () => {
    render(<MoneyFlow range="6" refreshKey={0} onViewTransactions={() => {}} />);

    await userEvent.click(await screen.findByRole("button", { name: /Food/ }));

    await waitFor(() => expect(getCategoryTrend).toHaveBeenCalledWith({ name: "Food", type: "expense", range: "6" }));
    expect(await screen.findByText("₹350")).toBeInTheDocument(); // total spent
    expect(screen.getByText("Total spent")).toBeInTheDocument();
    expect(screen.getByText("₹50.00")).toBeInTheDocument(); // average each
    expect(screen.getByRole("button", { name: /Food/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("treats an income category as income", async () => {
    getCategoryTrend.mockResolvedValue({ data: { data: { ...trend, category: "Salary", type: "income" } } });
    render(<MoneyFlow range="all" refreshKey={0} onViewTransactions={() => {}} />);

    await userEvent.click(await screen.findByRole("button", { name: /Salary/ }));

    await waitFor(() => expect(getCategoryTrend).toHaveBeenCalledWith({ name: "Salary", type: "income", range: "all" }));
    expect(await screen.findByText("Total received")).toBeInTheDocument();
  });

  it("hands the category, type and range start to the transactions view", async () => {
    const onView = vi.fn();
    render(<MoneyFlow range="all" refreshKey={0} onViewTransactions={onView} />);

    await userEvent.click(await screen.findByRole("button", { name: /Food/ }));
    await userEvent.click(await screen.findByRole("button", { name: "View transactions" }));

    expect(onView).toHaveBeenCalledWith({ category: "Food", type: "expense", from: "" });
  });

  it("shows an empty state when there is nothing to chart", async () => {
    getMoneyFlow.mockResolvedValue({ data: { data: { nodes: [], links: [], totalIncome: 0, totalExpenses: 0, balance: 0 } } });
    render(<MoneyFlow range="all" refreshKey={0} onViewTransactions={() => {}} />);
    expect(await screen.findByText(/No transactions in this period yet/)).toBeInTheDocument();
  });

  it("shows the error when loading fails", async () => {
    getMoneyFlow.mockRejectedValue({ request: {} });
    render(<MoneyFlow range="all" refreshKey={0} onViewTransactions={() => {}} />);
    expect(await screen.findByText("Cannot reach the server")).toBeInTheDocument();
  });
});
