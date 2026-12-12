import Transaction from "../models/Transaction.js";
import { HttpError } from "../middleware/errorHandler.js";

// Express 5 forwards rejected promises from async handlers to the error handler.

const DAY_MS = 864e5;

// User text is escaped before it becomes a regex, so "(" or ".*" can't break or slow the query.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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
 * @desc    Search, filter, sort and page the caller's transactions
 * @route   GET /api/transactions?q=&type=&category=&from=&to=&minAmount=&maxAmount=&sort=&order=&page=&limit=
 *          `from` and `to` are inclusive calendar days (UTC).
 */
export const getExpenses = async (req, res) => {
  const { type, category, q, from, to, minAmount, maxAmount, sort, order, page, limit } = req.valid.query;

  const filter = { userId: req.userId };
  if (type) filter.type = type;
  if (category) filter.category = category;
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ category: pattern }, { description: pattern }];
  }
  if (from || to) {
    filter.date = {
      ...(from && { $gte: from }),
      ...(to && { $lte: new Date(to.getTime() + DAY_MS - 1) }),
    };
  }
  if (minAmount !== undefined || maxAmount !== undefined) {
    filter.amount = {
      ...(minAmount !== undefined && { $gte: minAmount }),
      ...(maxAmount !== undefined && { $lte: maxAmount }),
    };
  }

  const direction = order === "asc" ? 1 : -1;
  // _id as a tie-breaker keeps page boundaries stable when sort values repeat.
  const sortSpec = { [sort]: direction, _id: direction };

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .sort(sortSpec)
      .skip((page - 1) * limit)
      .limit(limit),
    Transaction.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    count: transactions.length,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    data: transactions,
  });
};

/**
 * @desc    The caller's distinct categories, alphabetical (for filters and suggestions)
 * @route   GET /api/transactions/categories
 */
export const getCategories = async (req, res) => {
  const categories = await Transaction.distinct("category", { userId: req.userId });
  categories.sort((a, b) => a.localeCompare(b));
  res.status(200).json({ success: true, data: categories });
};

/**
 * @desc    Replace the editable fields of one of the caller's transactions
 * @route   PUT /api/transactions/:id
 */
export const updateTransaction = async (req, res) => {
  const transaction = await Transaction.findOneAndUpdate(
    { _id: req.valid.params.id, userId: req.userId },
    { $set: req.valid.body },
    { returnDocument: "after", runValidators: true }
  );

  if (!transaction) throw new HttpError(404, "Transaction not found");

  res.status(200).json({ success: true, data: transaction });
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
