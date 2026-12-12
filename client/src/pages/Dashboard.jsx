// Dashboard.jsx
import { useState } from "react";
import TransactionForm from "../components/TransactionForm";
import TransactionList from "../components/TransactionList";
import TransactionAnalytics from "../components/TransactionAnalytics";
import SummaryCards from "../components/SummaryCards";

const Dashboard = () => {
  const [refresh, setRefresh] = useState(false);

  const handleExpenseAdded = () => {
    setRefresh(prev => !prev);
  };

  return (
    <div className="container mt-4">
      <h2 className="mb-4">Finance Dashboard</h2>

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