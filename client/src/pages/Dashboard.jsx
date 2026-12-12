// Dashboard.jsx
import { useState } from "react";
import TransactionForm from "../components/TransactionForm";
import TransactionList from "../components/TransactionList";
import TransactionAnalytics from "../components/TransactionAnalytics";
import SummaryCards from "../components/SummaryCards";
import { useAuth } from "../context/AuthContext";

const Dashboard = () => {
  const [refresh, setRefresh] = useState(false);
  const { user, logout } = useAuth();

  const handleExpenseAdded = () => {
    setRefresh(prev => !prev);
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">Finance Dashboard</h2>
        <div>
          <span className="me-3 text-muted">{user.name}</span>
          <button className="btn btn-sm btn-outline-secondary" onClick={logout}>Log out</button>
        </div>
      </div>

      <div className="card p-3 mb-4">
        <TransactionForm onExpenseAdded={handleExpenseAdded} />
      </div>

      <div className="card p-3 mb-4">
        <TransactionList refresh={refresh} />
      </div>

      <div className="card p-3">
        <SummaryCards refresh={refresh} />
        <TransactionAnalytics refresh={refresh} />
      </div>
    </div>
  );
};

export default Dashboard;