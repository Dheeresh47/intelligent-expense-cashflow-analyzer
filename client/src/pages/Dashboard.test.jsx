import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dashboard from "./Dashboard";
import { getDashboardData, getExpenses, getCategories } from "../services/transactionService";

vi.mock("../services/transactionService", () => ({
  getDashboardData: vi.fn(),
  getExpenses: vi.fn(),
  getCategories: vi.fn(),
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
});
