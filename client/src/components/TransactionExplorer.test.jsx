import { describe, it, expect, vi, beforeEach } from "vitest";
import { useState } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TransactionExplorer from "./TransactionExplorer";
import { DEFAULT_FILTERS } from "../utils/filters";
import { getExpenses, deleteTransaction, updateTransaction } from "../services/transactionService.js";

vi.mock("../services/transactionService.js", () => ({
  getExpenses: vi.fn(),
  deleteTransaction: vi.fn(),
  updateTransaction: vi.fn(),
  createExpense: vi.fn(),
}));

const txns = [
  { _id: "1", type: "expense", amount: 250.5, category: "Food", description: "Lunch", date: "2026-01-15T00:00:00.000Z" },
  { _id: "2", type: "income", amount: 1000, category: "Salary", description: "", date: "2026-01-01T00:00:00.000Z" },
];
const page = (data, extra = {}) => ({ data: { data, total: data.length, pages: 1, page: 1, ...extra } });

// Holds the filter state like the Dashboard does.
const Harness = ({ onChanged = () => {}, initial = DEFAULT_FILTERS }) => {
  const [filters, setFilters] = useState(initial);
  return <TransactionExplorer filters={filters} onFiltersChange={setFilters} refreshKey={0} categories={["Food", "Salary"]} onChanged={onChanged} />;
};

const lastParams = () => getExpenses.mock.lastCall[0];

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("confirm", vi.fn(() => true));
  getExpenses.mockResolvedValue(page(txns));
});

describe("TransactionExplorer", () => {
  it("renders transactions with signed, exact amounts and a total", async () => {
    render(<Harness />);
    expect(await screen.findByText("−₹250.50")).toBeInTheDocument();
    expect(screen.getByText("+₹1,000.00")).toBeInTheDocument();
    expect(screen.getByText(/2 transactions · page 1 of 1/)).toBeInTheDocument();
  });

  it("sends only non-empty filters on the first load", async () => {
    render(<Harness />);
    await screen.findByText("−₹250.50");
    expect(lastParams()).toEqual({ sort: "date", order: "desc", page: 1, limit: 10 });
  });

  it("searches after typing pauses, and resets to page 1", async () => {
    render(<Harness initial={{ ...DEFAULT_FILTERS, page: 3 }} />);
    await screen.findByText("−₹250.50");

    await userEvent.type(screen.getByLabelText("Search transactions"), "lunch");

    await waitFor(() => expect(lastParams()).toMatchObject({ q: "lunch", page: 1 }), { timeout: 2000 });
  });

  it("filters by type, category and sort order", async () => {
    render(<Harness />);
    await screen.findByText("−₹250.50");

    await userEvent.selectOptions(screen.getByLabelText("Filter by type"), "expense");
    await userEvent.selectOptions(screen.getByLabelText("Filter by category"), "Food");
    await userEvent.selectOptions(screen.getByLabelText("Sort by"), "amount:asc");

    await waitFor(() =>
      expect(lastParams()).toMatchObject({ type: "expense", category: "Food", sort: "amount", order: "asc" })
    );
  });

  it("pages forward and back", async () => {
    getExpenses.mockResolvedValue(page(txns, { total: 25, pages: 3 }));
    render(<Harness />);
    await screen.findByText(/25 transactions · page 1 of 3/);
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(lastParams().page).toBe(2));
    expect(await screen.findByText(/page 2 of 3/)).toBeInTheDocument();
  });

  it("explains when filters match nothing and can clear them", async () => {
    getExpenses.mockResolvedValue(page([], { total: 0 }));
    render(<Harness initial={{ ...DEFAULT_FILTERS, category: "Food" }} />);
    expect(await screen.findByText("No transactions match these filters.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(lastParams().category).toBeUndefined());
  });

  it("shows an empty state for a new user", async () => {
    getExpenses.mockResolvedValue(page([], { total: 0 }));
    render(<Harness />);
    expect(await screen.findByText(/no transactions yet/i)).toBeInTheDocument();
  });

  it("shows the error when loading fails", async () => {
    getExpenses.mockRejectedValue({ response: { data: { message: "Authentication required" } } });
    render(<Harness />);
    expect(await screen.findByText("Authentication required")).toBeInTheDocument();
  });

  it("deletes after confirmation and tells the parent", async () => {
    deleteTransaction.mockResolvedValue({});
    const onChanged = vi.fn();
    render(<Harness onChanged={onChanged} />);

    await userEvent.click(await screen.findByRole("button", { name: "Delete Food transaction" }));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(deleteTransaction).toHaveBeenCalledWith("1");
  });

  it("does not delete when the confirmation is cancelled", async () => {
    confirm.mockReturnValue(false);
    render(<Harness />);
    await userEvent.click(await screen.findByRole("button", { name: "Delete Food transaction" }));
    expect(deleteTransaction).not.toHaveBeenCalled();
  });

  it("edits a transaction in a modal prefilled with its values", async () => {
    updateTransaction.mockResolvedValue({});
    const onChanged = vi.fn();
    render(<Harness onChanged={onChanged} />);

    await userEvent.click(await screen.findByRole("button", { name: "Edit Food transaction" }));
    const amount = await screen.findByLabelText(/Amount/);
    expect(amount).toHaveValue(250.5);
    expect(screen.getByLabelText("Category")).toHaveValue("Food");
    expect(screen.getByLabelText("Date")).toHaveValue("2026-01-15");

    await userEvent.clear(amount);
    await userEvent.type(amount, "300");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(updateTransaction).toHaveBeenCalledWith("1", {
      type: "expense", amount: 300, category: "Food", description: "Lunch", date: "2026-01-15",
    });
  });
});
