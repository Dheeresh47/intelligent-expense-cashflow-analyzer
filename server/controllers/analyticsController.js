import mongoose from "mongoose";
import Transaction from "../models/Transaction.js";
import { dateFilterFor } from "../utils/range.js";
import { buildFlow } from "../services/flow.js";
import { buildForecast, MAX_MONTHS } from "../services/forecast.js";
import { addMonths, monthKey, monthRange, round2 } from "../utils/months.js";

export const getDashboardData = async (req, res, next) => {
  try {
    const userId = req.userId;
    const { range } = req.valid.query; // validated: all | 1 | 3 | 6 | 12

    const dateFilter = dateFilterFor(range);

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

/**
 * @desc    Sankey data: income categories -> cashflow -> expense categories / savings
 * @route   GET /api/analytics/flow?range=
 */
export const getMoneyFlow = async (req, res) => {
  const { range } = req.valid.query;

  const rows = await Transaction.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(req.userId), ...dateFilterFor(range) } },
    { $group: { _id: { type: "$type", category: "$category" }, total: { $sum: "$amount" } } },
  ]);

  const pick = (type) =>
    rows.filter((r) => r._id.type === type).map((r) => ({ category: r._id.category, total: r.total }));

  res.status(200).json({ success: true, data: buildFlow(pick("income"), pick("expense")) });
};

/**
 * @desc    One category over time: monthly totals (gaps filled with 0), total, count, average
 * @route   GET /api/analytics/category?name=&type=&range=
 */
export const getCategoryTrend = async (req, res) => {
  const { name, type, range } = req.valid.query;

  const rows = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(req.userId),
        type,
        category: name,
        ...dateFilterFor(range),
      },
    },
    {
      $group: {
        _id: { year: { $year: "$date" }, month: { $month: "$date" } },
        total: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
  ]);

  const byMonth = new Map(
    rows.map((r) => [`${r._id.year}-${String(r._id.month).padStart(2, "0")}`, r])
  );
  const keys = [...byMonth.keys()].sort();

  // Continuous series from the first month with data to the current month.
  const monthly = keys.length
    ? monthRange(keys[0], monthKey(new Date())).map((month) => ({
        month,
        total: round2(byMonth.get(month)?.total ?? 0),
      }))
    : [];

  const total = round2(rows.reduce((sum, r) => sum + r.total, 0));
  const count = rows.reduce((sum, r) => sum + r.count, 0);

  res.status(200).json({
    success: true,
    data: { category: name, type, total, count, average: count ? round2(total / count) : 0, monthly },
  });
};

/**
 * @desc    Monthly cashflow history and a linear-trend projection
 * @route   GET /api/analytics/forecast?horizon=3
 */
export const getForecast = async (req, res) => {
  const { horizon } = req.valid.query;
  const now = new Date();
  const current = monthKey(now);

  // Only complete months inside the fitting window are needed.
  const windowStart = new Date(`${addMonths(current, -MAX_MONTHS)}-01T00:00:00.000Z`);
  const currentStart = new Date(`${current}-01T00:00:00.000Z`);

  const rows = await Transaction.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(req.userId),
        date: { $gte: windowStart, $lt: currentStart },
      },
    },
    {
      $group: {
        _id: { year: { $year: "$date" }, month: { $month: "$date" }, type: "$type" },
        total: { $sum: "$amount" },
      },
    },
  ]);

  const monthly = rows.map((r) => ({
    month: `${r._id.year}-${String(r._id.month).padStart(2, "0")}`,
    type: r._id.type,
    total: r.total,
  }));

  res.status(200).json({ success: true, data: { ...buildForecast(monthly, { now, horizon }), horizon } });
};
