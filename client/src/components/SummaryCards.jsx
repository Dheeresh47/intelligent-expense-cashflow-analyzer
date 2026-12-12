import { formatCurrency } from "../utils/format";

const SummaryCards = ({ data }) => {
  const cards = [
    { label: "Total income", value: formatCurrency(data.totalIncome), className: "text-success" },
    { label: "Total expenses", value: formatCurrency(data.totalExpenses), className: "text-danger" },
    {
      label: "Net cashflow",
      value: formatCurrency(data.balance),
      className: data.balance >= 0 ? "text-primary" : "text-danger",
    },
    { label: "Savings rate", value: `${data.savingsRate}%`, className: "text-info" },
  ];

  return (
    <div className="row g-3">
      {cards.map((card) => (
        <div className="col-6 col-lg-3" key={card.label}>
          <div className="card h-100 p-3">
            <div className="stat-label">{card.label}</div>
            <div className={`fs-3 fw-semibold ${card.className}`}>{card.value}</div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default SummaryCards;
