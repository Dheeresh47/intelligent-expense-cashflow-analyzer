import { useState } from "react";
import { Alert, Form } from "react-bootstrap";
import TransactionForm from "../components/TransactionForm";
import TransactionList from "../components/TransactionList";
import TransactionAnalytics from "../components/TransactionAnalytics";
import SummaryCards from "../components/SummaryCards";
import { useAuth } from "../context/AuthContext";
import { useDashboard } from "../hooks/useDashboard";

const RANGES = [
  { value: "all", label: "All time" },
  { value: "1", label: "Last month" },
  { value: "3", label: "Last 3 months" },
  { value: "6", label: "Last 6 months" },
  { value: "12", label: "Last 12 months" },
];

const Dashboard = () => {
  const [refreshKey, setRefreshKey] = useState(0);
  const [range, setRange] = useState("all");
  const { user, logout } = useAuth();
  const { data, loading, error } = useDashboard(range, refreshKey);

  const refresh = () => setRefreshKey((k) => k + 1);

  return (
    <>
      <nav className="navbar bg-white border-bottom mb-4">
        <div className="container">
          <span className="navbar-brand fw-semibold">Expense &amp; Cashflow Analyzer</span>
          <div className="d-flex align-items-center">
            <span className="me-3 text-muted d-none d-sm-inline">{user.name}</span>
            <button className="btn btn-sm btn-outline-secondary" onClick={logout}>
              Log out
            </button>
          </div>
        </div>
      </nav>

      <main className="container pb-5">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h1 className="h4 mb-0">Overview</h1>
          <Form.Select
            aria-label="Date range"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            style={{ width: "auto" }}
          >
            {RANGES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Form.Select>
        </div>

        {error && <Alert variant="danger">{error}</Alert>}

        {loading && !data ? (
          <div className="text-center my-5">
            <div className="spinner-border text-primary" role="status" aria-label="Loading" />
          </div>
        ) : (
          data && (
            <>
              <div className="mb-3">
                <SummaryCards data={data} />
              </div>
              <div className="mb-4">
                <TransactionAnalytics data={data} />
              </div>
            </>
          )
        )}

        <div className="row g-3">
          <div className="col-lg-4">
            <TransactionForm onExpenseAdded={refresh} />
          </div>
          <div className="col-lg-8">
            <TransactionList refresh={refreshKey} onChanged={refresh} />
          </div>
        </div>
      </main>
    </>
  );
};

export default Dashboard;
