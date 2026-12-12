import { useState } from "react";
import { Alert, Tabs, Tab } from "react-bootstrap";
import TransactionForm from "../components/TransactionForm";
import TransactionExplorer from "../components/TransactionExplorer";
import TransactionAnalytics from "../components/TransactionAnalytics";
import SummaryCards from "../components/SummaryCards";
import MoneyFlow from "../components/MoneyFlow";
import CashflowForecast from "../components/CashflowForecast";
import RangeSelect from "../components/RangeSelect";
import { useAuth } from "../context/AuthContext";
import { useDashboard } from "../hooks/useDashboard";
import { useCategories } from "../hooks/useCategories";
import { DEFAULT_FILTERS } from "../utils/filters";

const Dashboard = () => {
  const [refreshKey, setRefreshKey] = useState(0);
  const [range, setRange] = useState("all");
  const [tab, setTab] = useState("overview");
  const [txFilters, setTxFilters] = useState(DEFAULT_FILTERS);
  const { user, logout } = useAuth();
  const { data, loading, error } = useDashboard(range, refreshKey);
  const categories = useCategories(refreshKey);

  const refresh = () => setRefreshKey((k) => k + 1);

  // Drill-down from the money-flow chart: show that category's transactions.
  const viewTransactions = ({ category, type, from }) => {
    setTxFilters({ ...DEFAULT_FILTERS, category, type, from });
    setTab("transactions");
  };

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
              <RangeSelect value={range} onChange={setRange} />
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

          <Tab eventKey="flow" title="Money flow">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h1 className="h4 mb-0">Money flow</h1>
              <RangeSelect value={range} onChange={setRange} />
            </div>
            <MoneyFlow range={range} refreshKey={refreshKey} onViewTransactions={viewTransactions} />
          </Tab>

          <Tab eventKey="forecast" title="Forecast">
            <h1 className="h4 mb-3">Cashflow forecast</h1>
            <CashflowForecast refreshKey={refreshKey} />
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
