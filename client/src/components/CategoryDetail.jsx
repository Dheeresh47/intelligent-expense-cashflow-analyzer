import { useEffect, useState } from "react";
import { Alert, Button } from "react-bootstrap";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { getCategoryTrend } from "../services/transactionService";
import { errorMessage } from "../services/api";
import { formatCurrency, formatExact } from "../utils/format";
import { AXIS, COLORS, GRID, TOOLTIP } from "../utils/chartTheme";

const monthLabel = (key) =>
  new Date(`${key}-01`).toLocaleString("en-IN", { month: "short", year: "2-digit" });

/** One category over time: totals, a monthly bar chart, and a jump to its transactions. */
const CategoryDetail = ({ name, type, range, onViewTransactions }) => {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  useEffect(() => {
    let ignore = false;
    getCategoryTrend({ name, type, range })
      .then((res) => !ignore && setState({ data: res.data.data, loading: false, error: null }))
      .catch((err) => !ignore && setState({ data: null, loading: false, error: errorMessage(err, "Failed to load category.") }));
    return () => {
      ignore = true;
    };
  }, [name, type, range]);

  const { data, loading, error } = state;
  const stats = data && [
    { label: type === "income" ? "Total received" : "Total spent", value: formatCurrency(data.total) },
    { label: "Transactions", value: data.count },
    { label: "Average each", value: formatExact(data.average) },
  ];

  return (
    <div className="card p-3 mt-3">
      <div className="d-flex justify-content-between align-items-start mb-3">
        <h5 className="mb-0">
          {name} <small className="text-muted">over time</small>
        </h5>
        <Button size="sm" variant="outline-primary" onClick={onViewTransactions}>
          View transactions
        </Button>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {loading && <p className="text-muted mb-0">Loading…</p>}

      {data && (
        <>
          <div className="row g-3 mb-3">
            {stats.map((s) => (
              <div className="col-4" key={s.label}>
                <div className="stat-label">{s.label}</div>
                <div className="fs-5 fw-semibold">{s.value}</div>
              </div>
            ))}
          </div>

          {data.monthly.length === 0 ? (
            <p className="text-muted mb-0">No {name} transactions in this period.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.monthly.map((m) => ({ ...m, label: monthLabel(m.month) }))}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" {...AXIS} />
                <YAxis tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} {...AXIS} />
                <Tooltip formatter={formatCurrency} {...TOOLTIP} cursor={{ fill: "rgba(148,163,184,0.08)" }} />
                <Bar dataKey="total" name={name} fill={type === "income" ? COLORS.income : COLORS.expense} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </>
      )}
    </div>
  );
};

export default CategoryDetail;
