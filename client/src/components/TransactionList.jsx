import { useState, useEffect } from "react";
import { Alert } from "react-bootstrap";
import { getExpenses, deleteTransaction } from "../services/transactionService.js";
import { errorMessage } from "../services/api";
import { formatExact, formatDate } from "../utils/format";

const TransactionList = ({ refresh, onChanged }) => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    getExpenses()
      .then((res) => {
        if (ignore) return;
        setTransactions(res.data.data);
        setError(null);
      })
      .catch((err) => !ignore && setError(errorMessage(err, "Failed to load transactions.")))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [refresh]);

  const handleDelete = async (txn) => {
    if (!window.confirm(`Delete ${txn.category} transaction of ${formatExact(txn.amount)}?`)) return;
    try {
      await deleteTransaction(txn._id);
      setTransactions((prev) => prev.filter((t) => t._id !== txn._id));
      setError(null);
      onChanged?.(); // keep the summary and charts in sync
    } catch (err) {
      setError(errorMessage(err, "Failed to delete transaction."));
    }
  };

  return (
    <div className="card p-3">
      <h5 className="mb-3">Transactions</h5>

      {error && <Alert variant="danger">{error}</Alert>}

      {loading ? (
        <p className="text-muted mb-0">Loading transactions…</p>
      ) : transactions.length === 0 ? (
        <p className="text-muted mb-0">No transactions yet. Add your first one using the form.</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Description</th>
                <th className="text-end">Amount</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {transactions.map((txn) => (
                <tr key={txn._id}>
                  <td className="text-nowrap">{formatDate(txn.date)}</td>
                  <td className="text-nowrap">
                    <span className={`badge me-2 ${txn.type === "income" ? "bg-success" : "bg-danger"}`}>
                      {txn.type}
                    </span>
                    {txn.category}
                  </td>
                  <td className="text-muted">{txn.description}</td>
                  <td className={`text-end text-nowrap fw-semibold ${txn.type === "income" ? "text-success" : "text-danger"}`}>
                    {txn.type === "income" ? "+" : "−"}
                    {formatExact(txn.amount)}
                  </td>
                  <td className="text-end">
                    <button
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => handleDelete(txn)}
                      aria-label={`Delete ${txn.category} transaction`}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TransactionList;
