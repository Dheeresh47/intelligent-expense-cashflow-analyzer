import mongoose from "mongoose";
import Transaction from "../models/Transaction.js";

export const getDashboardData = async (req, res) => {
  try {
    // 🔒 Single User (Hardcoded for now)
    const userId = "507f1f77bcf86cd799439011";

    // ✅ Read range from query INSIDE controller
    const { range } = req.query;

    let dateFilter = {};

    if (range && range !== "all") {
      const months = parseInt(range);
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - months);

      dateFilter = { date: { $gte: startDate } };
    }

    /* ===============================
       Income & Expense Totals
    =============================== */

    const totals = await Transaction.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          ...dateFilter
        }
      },
      {
        $group: {
          _id: "$type",
          total: { $sum: "$amount" }
        }
      }
    ]);

    let totalIncome = 0;
    let totalExpenses = 0;

    totals.forEach(item => {
      if (item._id === "income") totalIncome = item.total;
      if (item._id === "expense") totalExpenses = item.total;
    });

    const balance = totalIncome - totalExpenses;

    const savingsRate =
      totalIncome > 0
        ? Number(((balance / totalIncome) * 100).toFixed(2))
        : 0;

    /* ===============================
       Monthly Trend
    =============================== */

    const rawMonthly = await Transaction.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          ...dateFilter
        }
      },
      {
        $group: {
          _id: {
            year: { $year: "$date" },
            month: { $month: "$date" },
            type: "$type"
          },
          total: { $sum: "$amount" }
        }
      }
    ]);

    const monthlyMap = {};

    rawMonthly.forEach(item => {
      const { year, month, type } = item._id;
      const key = `${year}-${String(month).padStart(2, "0")}`;

      if (!monthlyMap[key]) {
        monthlyMap[key] = {
          month: key,
          income: 0,
          expense: 0
        };
      }

      monthlyMap[key][type] = item.total;
    });

    const monthlyTrend = Object.values(monthlyMap).sort((a, b) =>
      a.month.localeCompare(b.month)
    );

    /* ===============================
       Expense By Category
    =============================== */

    const expenseByCategory = await Transaction.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          type: "expense",
          ...dateFilter
        }
      },
      {
        $group: {
          _id: "$category",
          total: { $sum: "$amount" }
        }
      },
      { $sort: { total: -1 } }
    ]);

    /* ===============================
       Final Response
    =============================== */

    res.status(200).json({
      success: true,
      data: {
        totalIncome,
        totalExpenses,
        balance,
        savingsRate,
        monthlyTrend,
        expenseByCategory
      }
    });

  } catch (error) {
    console.error("Dashboard Error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};