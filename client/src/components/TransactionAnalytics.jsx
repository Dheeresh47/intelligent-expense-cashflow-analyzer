import { useEffect, useState } from "react";
import { getDashboardData } from "../services/transactionService";
import {
  PieChart,
  Pie,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const COLORS = [
  "#FF4560",
  "#775DD0",
  "#3F51B5",
  "#00C49F",
  "#FFBB28",
  "#26A69A",
  "#EC407A",
];

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

const TransactionAnalytics = ({ refresh }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await getDashboardData();
        setData(res.data.data);
      } catch (err) {
        setError("Failed to load analytics data.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [refresh]);

  if (loading)
    return (
      <div className="text-center my-4">
        <div className="spinner-border text-primary" />
      </div>
    );

  if (error)
    return (
      <div className="alert alert-danger text-center">
        {error}
      </div>
    );

  const formattedTrend = data.monthlyTrend.map((item) => {
    const date = new Date(item.month + "-01");
    return {
      ...item,
      month: date.toLocaleString("default", {
        month: "short",
        year: "numeric",
      }),
    };
  });

  const pieData = data.expenseByCategory.map((item, index) => ({
    name: item._id,
    value: item.total,
    fill: COLORS[index % COLORS.length],
  }));

  return (
    <div className="mt-4">

      <h4 className="mb-4">Expense Breakdown</h4>

      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={pieData}
            dataKey="value"
            nameKey="name"
            outerRadius={110}
            label
          />
          <Tooltip formatter={(value) => formatCurrency(value)} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>

      <h4 className="mt-5 mb-3">Monthly Income vs Expense</h4>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={formattedTrend}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip formatter={(value) => formatCurrency(value)} />
          <Legend />

          <Line type="monotone" dataKey="income" stroke="#00C49F" strokeWidth={3} />
          <Line type="monotone" dataKey="expense" stroke="#FF4560" strokeWidth={3} />
        </LineChart>
      </ResponsiveContainer>

    </div>
  );
};

export default TransactionAnalytics;