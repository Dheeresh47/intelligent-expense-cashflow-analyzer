import Transaction from "../models/Transaction.js";
import { HttpError } from "../middleware/errorHandler.js";

// Express 5 forwards rejected promises from async handlers to the error handler.

/**
 * @desc    Create a transaction (income or expense)
 * @route   POST /api/transactions
 */
export const createExpense = async (req, res) => {
  const transaction = await Transaction.create({
    ...req.valid.body,
    userId: req.userId, // from the verified token, never the request body
  });

  res.status(201).json({ success: true, data: transaction });
};

/**
 * @desc    List transactions, newest first; optional ?type=expense|income
 * @route   GET /api/transactions
 */
export const getExpenses = async (req, res) => {
  const { type } = req.valid.query;
  const filter = { userId: req.userId, ...(type && { type }) };

  const transactions = await Transaction.find(filter).sort({ date: -1 });

  res.status(200).json({
    success: true,
    count: transactions.length,
    data: transactions,
  });
};

/**
 * @desc    Delete a transaction
 * @route   DELETE /api/transactions/:id
 */
export const deleteTransaction = async (req, res) => {
  const transaction = await Transaction.findOneAndDelete({
    _id: req.valid.params.id,
    userId: req.userId,
  });

  if (!transaction) throw new HttpError(404, "Transaction not found");

  res.status(200).json({
    success: true,
    message: "Transaction deleted successfully",
  });
};
