import mongoose from "mongoose";
import Transaction from "../models/Transaction.js";
import { DEMO_USER_ID } from "../config/constants.js";

export const getDashboardData = async (req, res, next) => {
  try {
    const userId = DEMO_USER_ID;
    const { range } = req.valid.query; // validated: all | 1 | 3 | 6 | 12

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
    next(error);
  }
};