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
    await userEvent.type(screen.getByLabelText(/Amount/), "1500");
    await userEvent.type(screen.getByLabelText("Category"), "Salary");
    await userEvent.type(screen.getByLabelText("Date"), "2026-01-15");
    await userEvent.click(screen.getByRole("button", { name: "Add transaction" }));

    await waitFor(() => expect(onAdded).toHaveBeenCalled());
    expect(createExpense).toHaveBeenCalledWith({
      type: "income", amount: 1500, category: "Salary", description: "", date: "2026-01-15",
    });
    expect(screen.getByLabelText(/Amount/)).toHaveValue(null);
    expect(screen.getByLabelText("Category")).toHaveValue("");
  });

  it("shows the server's validation error and keeps what the user typed", async () => {
    createExpense.mockRejectedValue({
      response: { data: { message: "Validation failed", errors: [{ field: "date", message: "date cannot be in the future" }] } },
    });
    const onAdded = vi.fn();
    render(<TransactionForm onExpenseAdded={onAdded} />);

    await userEvent.type(screen.getByLabelText(/Amount/), "10");
    await userEvent.type(screen.getByLabelText("Category"), "Food");
    await userEvent.type(screen.getByLabelText("Date"), "2026-01-15");
    await userEvent.click(screen.getByRole("button", { name: "Add transaction" }));

    expect(await screen.findByText("date: date cannot be in the future")).toBeInTheDocument();
    expect(onAdded).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Category")).toHaveValue("Food");
  });
});
