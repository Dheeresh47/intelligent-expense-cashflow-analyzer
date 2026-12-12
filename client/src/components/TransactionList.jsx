// TransactionList.jsx
import { useState, useEffect } from "react";
import {
  getExpenses,
  deleteTransaction
} from "../services/transactionService.js";

const TransactionList = ({ refresh }) => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTransactions = async () => {
    try {
      const res = await getExpenses();
      setTransactions(res.data.data);
    } catch (error) {
      console.error("Failed to fetch transactions", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [refresh]);

  const handleDelete = async (id) => {
    try {
      await deleteTransaction(id);

      // Remove deleted transaction from state (no page reload)
      setTransactions(prev =>
        prev.filter(txn => txn._id !== id)
      );

    } catch (error) {
      console.error("Delete failed", error);
    }
  };

  if (loading) return <p>Loading Transactions...</p>;

  if (!transactions.length) {
    return <p className="text-muted">No Transactions added yet.</p>;
  }

  return (
    <div>
      <h4 className="mb-4">Transaction List</h4>

      <table className="table table-bordered table-hover">
        <thead>
          <tr>
            <th>Type</th>
            <th>Amount</th>
            <th>Category</th>
            <th>Description</th>
            <th>Date</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map(txn => (
            <tr key={txn._id}>
              <td>
                <span
                  className={`badge ${
                    txn.type === "income"
                      ? "bg-success"
                      : "bg-danger"
                  }`}
                >
                  {txn.type}
                </span>
              </td>

              <td
                className={
                  txn.type === "income"
                    ? "text-success fw-bold"
                    : "text-danger fw-bold"
                }
              >
                ₹{txn.amount}
              </td>

              <td>{txn.category}</td>
              <td>{txn.description}</td>
              <td>{new Date(txn.date).toLocaleDateString()}</td>

              <td>
                <button
                  className="btn btn-sm btn-outline-danger"
                  onClick={() => handleDelete(txn._id)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TransactionList;