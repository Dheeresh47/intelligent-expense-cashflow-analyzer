import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TransactionForm from "./TransactionForm";
import { createExpense } from "../services/transactionService.js";

vi.mock("../services/transactionService.js", () => ({ createExpense: vi.fn() }));

describe("TransactionForm", () => {
  it("sends a numeric amount without a client-supplied userId, then resets and notifies", async () => {
    createExpense.mockResolvedValue({});
    const onAdded = vi.fn();
    render(<TransactionForm onExpenseAdded={onAdded} />);

    await userEvent.selectOptions(screen.getByLabelText("Type"), "income");
    await userEvent.type(screen.getByLabelText("Amount"), "1500");
    await userEvent.type(screen.getByLabelText("Category"), "Salary");
    await userEvent.type(screen.getByLabelText("Date"), "2026-01-15");
    await userEvent.click(screen.getByRole("button", { name: "Add Transaction" }));

    await waitFor(() => expect(onAdded).toHaveBeenCalled());
    expect(createExpense).toHaveBeenCalledWith({
      type: "income", amount: 1500, category: "Salary", description: "", date: "2026-01-15",
    });
    expect(screen.getByLabelText("Amount")).toHaveValue(null);
    expect(screen.getByLabelText("Category")).toHaveValue("");
  });
});
