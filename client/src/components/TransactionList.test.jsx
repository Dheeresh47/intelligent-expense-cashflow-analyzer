import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TransactionList from "./TransactionList";
import { getExpenses, deleteTransaction } from "../services/transactionService.js";

vi.mock("../services/transactionService.js", () => ({ getExpenses: vi.fn(), deleteTransaction: vi.fn() }));

const txns = [
  { _id: "1", type: "expense", amount: 250.5, category: "Food", description: "Lunch", date: "2026-01-15T00:00:00.000Z" },
  { _id: "2", type: "income", amount: 1000, category: "Salary", description: "", date: "2026-01-01T00:00:00.000Z" },
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("confirm", vi.fn(() => true));
});

describe("TransactionList", () => {
  it("renders transactions with signed, exact amounts", async () => {
    getExpenses.mockResolvedValue({ data: { data: txns } });
    render(<TransactionList refresh={0} />);

    expect(await screen.findByText("−₹250.50")).toBeInTheDocument();
    expect(screen.getByText("+₹1,000.00")).toBeInTheDocument();
  });

  it("shows an empty state", async () => {
    getExpenses.mockResolvedValue({ data: { data: [] } });
    render(<TransactionList refresh={0} />);
    expect(await screen.findByText(/no transactions yet/i)).toBeInTheDocument();
  });

  it("shows the error when loading fails", async () => {
    getExpenses.mockRejectedValue({ response: { data: { message: "Authentication required" } } });
    render(<TransactionList refresh={0} />);
    expect(await screen.findByText("Authentication required")).toBeInTheDocument();
  });

  it("deletes after confirmation and tells the parent to refresh", async () => {
    getExpenses.mockResolvedValue({ data: { data: txns } });
    deleteTransaction.mockResolvedValue({});
    const onChanged = vi.fn();
    render(<TransactionList refresh={0} onChanged={onChanged} />);

    await userEvent.click(await screen.findByRole("button", { name: "Delete Food transaction" }));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(deleteTransaction).toHaveBeenCalledWith("1");
    expect(screen.queryByText("Lunch")).not.toBeInTheDocument();
  });

  it("does nothing when the confirmation is cancelled", async () => {
    confirm.mockReturnValue(false);
    getExpenses.mockResolvedValue({ data: { data: txns } });
    render(<TransactionList refresh={0} />);

    await userEvent.click(await screen.findByRole("button", { name: "Delete Food transaction" }));
    expect(deleteTransaction).not.toHaveBeenCalled();
  });
});
