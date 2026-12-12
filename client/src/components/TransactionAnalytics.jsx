import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { formatCurrency } from "../utils/format";

const COLORS = ["#FF4560", "#775DD0", "#3F51B5", "#00C49F", "#FFBB28", "#26A69A", "#EC407A"];

const Empty = ({ children }) => (
  <p className="text-muted text-center py-5 mb-0">{children}</p>
);

const TransactionAnalytics = ({ data }) => {
  const trend = data.monthlyTrend.map((item) => ({
    ...item,
    month: new Date(`${item.month}-01`).toLocaleString("en-IN", { month: "short", year: "numeric" }),
  }));

  const pie = data.expenseByCategory.map((item) => ({ name: item._id, value: item.total }));

  return (
    <div className="row g-3">
      <div className="col-lg-5">
        <div className="card h-100 p-3">
          <h5 className="mb-3">Spending by category</h5>
          {pie.length === 0 ? (
            <Empty>No expenses in this period.</Empty>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={pie} dataKey="value" nameKey="name" outerRadius={100}>
                  {pie.map((entry, i) => (
                    <Cell key={entry.name} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={formatCurrency} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="col-lg-7">
        <div className="card h-100 p-3">
          <h5 className="mb-3">Monthly income vs expense</h5>
          {trend.length === 0 ? (
            <Empty>No transactions in this period.</Empty>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} />
                <Tooltip formatter={formatCurrency} />
                <Legend />
                <Line type="monotone" dataKey="income" stroke="#00C49F" strokeWidth={3} />
                <Line type="monotone" dataKey="expense" stroke="#FF4560" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};

export default TransactionAnalytics;
