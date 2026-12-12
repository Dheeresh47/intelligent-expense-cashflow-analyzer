import Transaction from "../models/Transaction.js";

/**
 * @desc    Create new transaction (income or expense)
 * @route   POST /api/transactions
 */
export const createExpense = async (req, res) => {
  try {
    const expense = await Transaction.create(req.body);

    res.status(201).json({
      success: true,
      data: expense
    });

  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


/**
 * @desc    Get all transactions (optionally filter by type)
 * @route   GET /api/transactions?type=expense
 * @route   GET /api/transactions?type=income
 */
export const getExpenses = async (req, res) => {
  try {
    const { type } = req.query;

    let filter = {};

    if (type === "expense") {
      // Include records where type is missing OR explicitly expense
      filter = {
        $or: [
          { type: "expense" },
          { type: { $exists: false } }
        ]
      };
    }

    if (type === "income") {
      filter = { type: "income" };
    }

    const expenses = await Transaction.find(filter).sort({ date: -1 });

    res.status(200).json({
      success: true,
      count: expenses.length,
      data: expenses
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Delete transaction

export const deleteTransaction = async (req, res) => {
  try {
    const { id } = req.params;

    const transaction = await Transaction.findByIdAndDelete(id);

    if (!transaction) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    res.status(200).json({
      success: true,
      message: "Transaction deleted successfully"
    });

  } catch (error) {
    console.error("Delete error:", error);
    res.status(500).json({ message: "Server Error" });
  }
};
