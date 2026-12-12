import { useState } from "react";
import { Alert } from "react-bootstrap";
import TransactionForm from "../components/TransactionForm";
import TransactionExplorer from "../components/TransactionExplorer";
import TransactionAnalytics from "../components/TransactionAnalytics";
import SummaryCards from "../components/SummaryCards";
import Insights from "../components/Insights";
import MoneyFlow from "../components/MoneyFlow";
import CashflowForecast from "../components/CashflowForecast";
import RangeSelect from "../components/RangeSelect";
import { IconLogo, IconOverview, IconFlow, IconForecast, IconList } from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import { useDashboard } from "../hooks/useDashboard";
import { useCategories } from "../hooks/useCategories";
import { DEFAULT_FILTERS } from "../utils/filters";

const SECTIONS = [
  { key: "overview", label: "Overview", icon: IconOverview, subtitle: "Your cashflow at a glance", range: true },
  { key: "flow", label: "Money flow", icon: IconFlow, subtitle: "Follow your income to where it ends up", range: true },
  { key: "forecast", label: "Forecast", icon: IconForecast, subtitle: "A simple trend-based estimate of the next months" },
  { key: "transactions", label: "Transactions", icon: IconList, subtitle: "Search, filter and edit every transaction" },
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
  const current = SECTIONS.find((s) => s.key === tab);

  // Drill-down from the money-flow chart: show that category's transactions.
  const viewTransactions = ({ category, type, from }) => {
    setTxFilters({ ...DEFAULT_FILTERS, category, type, from });
    setTab("transactions");
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <IconLogo />
          </span>
          <div>
            <div className="brand-name">Cashflow</div>
            <div className="brand-sub">Expense analyzer</div>
          </div>
        </div>

        <div className="nav-list" role="tablist" aria-orientation="vertical" aria-label="Sections">
          {SECTIONS.map(({ key, label, icon }) => {
            const Icon = icon;
            return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`tab-${key}`}
              aria-selected={tab === key}
              aria-controls="panel"
              className="nav-btn"
              onClick={() => setTab(key)}
            >
              <Icon />
              {label}
            </button>
            );
          })}
        </div>

        <div className="sidebar-user">
          <span className="avatar" aria-hidden="true">
            {user.name?.[0]?.toUpperCase() ?? "?"}
          </span>
          <span className="name">{user.name}</span>
          <button className="btn btn-sm btn-outline-secondary" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1 className="page-title">{current.label}</h1>
            <p className="page-sub">{current.subtitle}</p>
          </div>
          {current.range && <RangeSelect value={range} onChange={setRange} />}
        </header>

        <div role="tabpanel" id="panel" aria-labelledby={`tab-${tab}`}>
          {tab === "overview" && (
            <>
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
                    <Insights data={data} />
                    <TransactionAnalytics data={data} />
                  </>
                )
              )}
            </>
          )}

          {tab === "flow" && <MoneyFlow range={range} refreshKey={refreshKey} onViewTransactions={viewTransactions} />}

          {tab === "forecast" && <CashflowForecast refreshKey={refreshKey} />}

          {tab === "transactions" && (
            <div className="row g-3">
              <div className="col-xl-4">
                <TransactionForm onSaved={refresh} categories={categories} />
              </div>
              <div className="col-xl-8">
                <TransactionExplorer
                  filters={txFilters}
                  onFiltersChange={setTxFilters}
                  refreshKey={refreshKey}
                  categories={categories}
                  onChanged={refresh}
                />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
