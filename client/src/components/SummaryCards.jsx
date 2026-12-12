import { formatCurrency } from "../utils/format";
import { IconDown, IconUp, IconScale, IconPercent } from "./Icons";

const SummaryCards = ({ data }) => {
  const cards = [
    { label: "Total income", value: formatCurrency(data.totalIncome), color: "var(--income)", icon: IconDown, hint: "Money in" },
    { label: "Total expenses", value: formatCurrency(data.totalExpenses), color: "var(--expense)", icon: IconUp, hint: "Money out" },
    {
      label: "Net cashflow",
      value: formatCurrency(data.balance),
      color: data.balance >= 0 ? "var(--accent)" : "var(--expense)",
      icon: IconScale,
      negative: data.balance < 0,
      hint: data.balance >= 0 ? "Income minus expenses" : "Spending exceeds income",
    },
    { label: "Savings rate", value: `${data.savingsRate}%`, color: "var(--sky)", icon: IconPercent, hint: "Share of income kept" },
  ];

  return (
    <div className="row g-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
        <div className="col-6 col-xl-3" key={card.label}>
          <div className="card kpi h-100" style={{ "--kpi-color": card.color }}>
            <div className="kpi-head">
              <div className="stat-label">{card.label}</div>
              <span className="kpi-icon">
                <Icon width={16} height={16} />
              </span>
            </div>
            <div className={`kpi-value num${card.negative ? " text-danger" : ""}`}>{card.value}</div>
            <div className="kpi-hint">{card.hint}</div>
          </div>
        </div>
        );
      })}
    </div>
  );
};

export default SummaryCards;
