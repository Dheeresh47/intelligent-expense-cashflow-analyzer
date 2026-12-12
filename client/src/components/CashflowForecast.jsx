import { useState } from "react";
import { Alert, Form } from "react-bootstrap";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { useForecast } from "../hooks/useForecast";
import { toChartRows, confidenceLabel } from "../utils/forecast";
import { formatCurrency } from "../utils/format";
import { AXIS, COLORS, GRID, LEGEND, TOOLTIP } from "../utils/chartTheme";

const monthLabel = (key) =>
  new Date(`${key}-01`).toLocaleString("en-IN", { month: "short", year: "2-digit" });

const HORIZONS = [3, 6];

/** Cashflow timeline: real months as solid lines, a labelled estimate as dashed lines. */
const CashflowForecast = ({ refreshKey }) => {
  const [horizon, setHorizon] = useState(3);
  const { data, loading, error } = useForecast(horizon, refreshKey);

  if (error) return <Alert variant="danger">{error}</Alert>;
  if (loading && !data) {
    return (
      <div className="text-center my-5">
        <div className="spinner-border text-primary" role="status" aria-label="Loading" />
      </div>
    );
  }

  if (!data.sufficient) {
    return (
      <div className="card p-4 text-center">
        <h5>Not enough history to project yet</h5>
        <p className="text-muted mb-0">
          The forecast needs at least {data.minMonths} complete months of transactions. You have {data.monthsUsed}.
          The current month isn&apos;t counted until it ends.
        </p>
      </div>
    );
  }

  const rows = toChartRows(data).map((r) => ({ ...r, label: monthLabel(r.month) }));
  const avgNet = data.history.reduce((s, h) => s + h.net, 0) / data.history.length;
  const next = data.projection[0];
  const incomeConfidence = confidenceLabel(data.fit.income.r2);
  const expenseConfidence = confidenceLabel(data.fit.expense.r2);
  const irregular = incomeConfidence.level === "low" || expenseConfidence.level === "low";

  const cards = [
    { label: `Projected net, ${monthLabel(next.month)}`, value: formatCurrency(next.net), tone: next.net >= 0 ? "text-accent" : "text-danger" },
    { label: "Average net per month", value: formatCurrency(avgNet), tone: avgNet >= 0 ? "text-accent" : "text-danger" },
    { label: "Months analysed", value: data.monthsUsed, tone: "" },
  ];

  return (
    <>
      <div className="row g-3 mb-3">
        {cards.map((c) => (
          <div className="col-12 col-md-4" key={c.label}>
            <div className="card h-100 p-3">
              <div className="stat-label">{c.label}</div>
              <div className={`fs-3 fw-semibold num ${c.tone}`}>{c.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-3">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="mb-0">Cashflow timeline</h5>
          <Form.Select aria-label="Projection length" value={horizon} onChange={(e) => setHorizon(Number(e.target.value))} style={{ width: "auto" }}>
            {HORIZONS.map((h) => (
              <option key={h} value={h}>Project {h} months</option>
            ))}
          </Form.Select>
        </div>

        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={rows}>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="label" {...AXIS} />
            <YAxis tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} {...AXIS} />
            <Tooltip formatter={formatCurrency} {...TOOLTIP} />
            <Legend {...LEGEND} />
            <Line type="monotone" dataKey="income" name="Income" stroke={COLORS.income} strokeWidth={3} dot connectNulls={false} />
            <Line type="monotone" dataKey="expense" name="Expenses" stroke={COLORS.expense} strokeWidth={3} dot connectNulls={false} />
            <Line type="monotone" dataKey="projIncome" name="Income (estimate)" stroke={COLORS.income} strokeWidth={2} strokeDasharray="6 4" dot={false} />
            <Line type="monotone" dataKey="projExpense" name="Expenses (estimate)" stroke={COLORS.expense} strokeWidth={2} strokeDasharray="6 4" dot={false} />
          </LineChart>
        </ResponsiveContainer>

        {irregular && (
          <Alert variant="warning" className="mt-3 mb-0">
            Your {incomeConfidence.level === "low" ? "income" : "spending"} varies a lot from month to month, so treat
            the dashed estimate with caution.
          </Alert>
        )}

        <p className="text-muted small mt-3 mb-0">
          <strong>Estimate, not a prediction.</strong> Dashed lines extend a straight-line trend fitted to your last{" "}
          {data.monthsUsed} complete months of income and expenses (least squares), floored at zero. Income looks{" "}
          {incomeConfidence.text} (R² {data.fit.income.r2}); expenses look {expenseConfidence.text} (R²{" "}
          {data.fit.expense.r2}). It can&apos;t know about one-off events such as a bonus or a big purchase.
        </p>
      </div>
    </>
  );
};

export default CashflowForecast;
