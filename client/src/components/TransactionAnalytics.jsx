import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { formatCurrency } from "../utils/format";
import { AXIS, COLORS, GRID, LEGEND, PALETTE, TOOLTIP } from "../utils/chartTheme";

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
                <Pie data={pie} dataKey="value" nameKey="name" innerRadius={62} outerRadius={100} paddingAngle={2} stroke="none">
                  {pie.map((entry, i) => (
                    <Cell key={entry.name} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={formatCurrency} {...TOOLTIP} />
                <Legend {...LEGEND} />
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
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="fill-income" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={COLORS.income} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={COLORS.income} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="fill-expense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={COLORS.expense} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={COLORS.expense} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="month" {...AXIS} />
                <YAxis tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} {...AXIS} />
                <Tooltip formatter={formatCurrency} {...TOOLTIP} />
                <Legend {...LEGEND} />
                <Area type="monotone" dataKey="income" stroke={COLORS.income} strokeWidth={2.5} fill="url(#fill-income)" />
                <Area type="monotone" dataKey="expense" stroke={COLORS.expense} strokeWidth={2.5} fill="url(#fill-expense)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};

export default TransactionAnalytics;
