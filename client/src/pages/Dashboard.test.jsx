import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dashboard from "./Dashboard";
import { getDashboardData, getExpenses, getCategories, getMoneyFlow, getCategoryTrend, getForecast } from "../services/transactionService";

vi.mock("../services/transactionService", () => ({
  getDashboardData: vi.fn(),
  getExpenses: vi.fn(),
  getCategories: vi.fn(),
  getMoneyFlow: vi.fn(),
  getForecast: vi.fn(),
  getCategoryTrend: vi.fn(),
  updateTransaction: vi.fn(),
  createExpense: vi.fn(),
  deleteTransaction: vi.fn(),
}));
const logout = vi.fn();
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ user: { name: "Ada" }, logout }) }));

const overview = { totalIncome: 5000, totalExpenses: 2000, balance: 3000, savingsRate: 60, monthlyTrend: [], expenseByCategory: [] };

beforeEach(() => {
  vi.clearAllMocks();
  getDashboardData.mockResolvedValue({ data: { data: overview } });
  getExpenses.mockResolvedValue({ data: { data: [], total: 0, pages: 1, page: 1 } });
  getCategories.mockResolvedValue({ data: { data: ["Food"] } });
});

describe("Dashboard", () => {
  it("loads the overview for all time and greets the user", async () => {
    render(<Dashboard />);

    expect(await screen.findByText("₹5,000")).toBeInTheDocument();
    expect(getDashboardData).toHaveBeenCalledWith("all");
    expect(screen.getByText("Ada")).toBeInTheDocument();
  });

  it("refetches with the chosen range", async () => {
    render(<Dashboard />);
    await screen.findByText("₹5,000");

    await userEvent.selectOptions(screen.getByLabelText("Date range"), "3");

    await waitFor(() => expect(getDashboardData).toHaveBeenLastCalledWith("3"));
  });

  it("shows an error when the overview cannot be loaded", async () => {
    getDashboardData.mockRejectedValue({ request: {} });
    render(<Dashboard />);
    expect(await screen.findByText("Cannot reach the server")).toBeInTheDocument();
  });

  it("logs out", async () => {
    render(<Dashboard />);
    await userEvent.click(await screen.findByRole("button", { name: "Log out" }));
    expect(logout).toHaveBeenCalled();
  });

  it("shows the transaction explorer and form in the Transactions tab", async () => {
    render(<Dashboard />);
    await userEvent.click(await screen.findByRole("tab", { name: "Transactions" }));

    expect(await screen.findByLabelText("Search transactions")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add transaction" })).toBeInTheDocument();
  });

  it("drills from the money-flow chart into that category's transactions", async () => {
    getMoneyFlow.mockResolvedValue({
      data: { data: {
        totalIncome: 0, totalExpenses: 100, balance: -100,
        nodes: [
          { id: "hub", kind: "hub", name: "Cashflow", value: 100 },
          { id: "deficit", kind: "deficit", name: "Shortfall", value: 100 },
          { id: "out:Food", kind: "expense", name: "Food", value: 100 },
        ],
        links: [{ source: "deficit", target: "hub", value: 100 }, { source: "hub", target: "out:Food", value: 100 }],
      } },
    });
    getCategoryTrend.mockResolvedValue({ data: { data: { category: "Food", type: "expense", total: 100, count: 1, average: 100, monthly: [] } } });
    render(<Dashboard />);

    await userEvent.click(await screen.findByRole("tab", { name: "Money flow" }));
    await userEvent.click(await screen.findByRole("button", { name: /Food/ }));
    await userEvent.click(await screen.findByRole("button", { name: "View transactions" }));

    expect(await screen.findByLabelText("Search transactions")).toBeInTheDocument();
    await waitFor(() => expect(getExpenses).toHaveBeenLastCalledWith(expect.objectContaining({ category: "Food", type: "expense" })));
    expect(screen.getByLabelText("Filter by category")).toHaveValue("Food");
  });

  it("shows calculated highlights and says they are not AI", async () => {
    getDashboardData.mockResolvedValue({
      data: { data: { ...overview, expenseByCategory: [{ _id: "Rent", total: 1500 }, { _id: "Food", total: 500 }] } },
    });
    render(<Dashboard />);

    expect(await screen.findByText("Rent is 75% of your expenses (₹1,500).")).toBeInTheDocument();
    expect(screen.getByText(/fixed rules, not AI/)).toBeInTheDocument();
  });

  it("marks the active section for assistive tech", async () => {
    getForecast.mockResolvedValue({ data: { data: { sufficient: false, monthsUsed: 0, minMonths: 3, history: [], projection: [] } } });
    render(<Dashboard />);
    await screen.findByText("₹5,000");

    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("tab", { name: "Forecast" }));
    expect(screen.getByRole("tab", { name: "Forecast" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "false");
  });
});
