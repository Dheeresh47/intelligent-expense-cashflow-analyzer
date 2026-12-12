import { useEffect, useState } from "react";
import { getDashboardData } from "../services/transactionService";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

const SummaryCards = ({ refresh }) => {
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
        setError("Failed to load summary data.");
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

  return (
    <div className="row mb-4">
      <div className="col-md-3">
        <div className="card shadow-sm p-3 text-center">
          <h6>Total Income</h6>
          <h3 className="text-success">
            {formatCurrency(data.totalIncome)}
          </h3>
        </div>
      </div>

      <div className="col-md-3">
        <div className="card shadow-sm p-3 text-center">
          <h6>Total Expense</h6>
          <h3 className="text-danger">
            {formatCurrency(data.totalExpenses)}
          </h3>
        </div>
      </div>

      <div className="col-md-3">
        <div className="card shadow-sm p-3 text-center">
          <h6>Net Cashflow</h6>
          <h3 className={data.balance >= 0 ? "text-primary" : "text-danger"}>
            {formatCurrency(data.balance)}
          </h3>
        </div>
      </div>

      <div className="col-md-3">
        <div className="card shadow-sm p-3 text-center">
          <h6>Savings Rate</h6>
          <h3 className="text-info">
            {data.savingsRate}%
          </h3>
        </div>
      </div>
    </div>
  );
};

export default SummaryCards;