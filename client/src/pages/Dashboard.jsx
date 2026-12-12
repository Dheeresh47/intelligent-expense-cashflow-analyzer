import { useState } from "react";
import { Alert, Form, Tabs, Tab } from "react-bootstrap";
import TransactionForm from "../components/TransactionForm";
import TransactionExplorer from "../components/TransactionExplorer";
import TransactionAnalytics from "../components/TransactionAnalytics";
import SummaryCards from "../components/SummaryCards";
import { useAuth } from "../context/AuthContext";
import { useDashboard } from "../hooks/useDashboard";
import { useCategories } from "../hooks/useCategories";
import { DEFAULT_FILTERS } from "../utils/filters";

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
  const [tab, setTab] = useState("overview");
  const [txFilters, setTxFilters] = useState(DEFAULT_FILTERS);
  const { user, logout } = useAuth();
  const { data, loading, error } = useDashboard(range, refreshKey);
  const categories = useCategories(refreshKey);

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
        <Tabs activeKey={tab} onSelect={(k) => setTab(k)} className="mb-3" mountOnEnter>
          <Tab eventKey="overview" title="Overview">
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
                  <TransactionAnalytics data={data} />
                </>
              )
            )}
          </Tab>

          <Tab eventKey="transactions" title="Transactions">
            <div className="row g-3">
              <div className="col-lg-4">
                <TransactionForm onSaved={refresh} categories={categories} />
              </div>
              <div className="col-lg-8">
                <TransactionExplorer
                  filters={txFilters}
                  onFiltersChange={setTxFilters}
                  refreshKey={refreshKey}
                  categories={categories}
                  onChanged={refresh}
                />
              </div>
            </div>
          </Tab>
        </Tabs>
      </main>
    </>
  );
};

export default Dashboard;
