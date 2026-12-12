import { useState, useEffect } from "react";
import { Alert, Modal, Form, Button } from "react-bootstrap";
import TransactionForm from "./TransactionForm";
import { deleteTransaction } from "../services/transactionService.js";
import { errorMessage } from "../services/api";
import { useTransactions } from "../hooks/useTransactions";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { formatExact, formatDate } from "../utils/format";
import { DEFAULT_FILTERS } from "../utils/filters";

const SORTS = [
  { value: "date:desc", label: "Newest first" },
  { value: "date:asc", label: "Oldest first" },
  { value: "amount:desc", label: "Amount: high to low" },
  { value: "amount:asc", label: "Amount: low to high" },
];

/**
 * Searchable, filterable, paged transaction table with edit and delete.
 * Filters live in the parent so other views (e.g. the money-flow chart) can drive them.
 */
const TransactionExplorer = ({ filters, onFiltersChange, refreshKey, categories, onChanged }) => {
  const { rows, total, pages, loading, error } = useTransactions(filters, refreshKey);
  const [actionError, setActionError] = useState(null);
  const [editing, setEditing] = useState(null);

  // The search box updates instantly; the query only runs after typing pauses.
  const [search, setSearch] = useState(filters.q);
  const debouncedSearch = useDebouncedValue(search, 300);
  useEffect(() => {
    if (debouncedSearch !== filters.q) onFiltersChange({ ...filters, q: debouncedSearch, page: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const setFilter = (patch) => onFiltersChange({ ...filters, ...patch, page: 1 });
  const hasFilters = ["q", "type", "category", "from", "to"].some((k) => filters[k]);
  const clear = () => {
    setSearch("");
    onFiltersChange({ ...DEFAULT_FILTERS, sort: filters.sort, order: filters.order });
  };

  const handleDelete = async (txn) => {
    if (!window.confirm(`Delete ${txn.category} transaction of ${formatExact(txn.amount)}?`)) return;
    try {
      await deleteTransaction(txn._id);
      setActionError(null);
      onChanged();
    } catch (err) {
      setActionError(errorMessage(err, "Failed to delete transaction."));
    }
  };

  const handleSaved = () => {
    setEditing(null);
    onChanged();
  };

  return (
    <div className="card p-3">
      <h5 className="mb-3">Transactions</h5>

      <div className="row g-2 mb-3">
        <div className="col-12 col-md-6">
          <Form.Control
            type="search"
            aria-label="Search transactions"
            placeholder="Search category or description"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="col-6 col-md-3">
          <Form.Select aria-label="Filter by type" value={filters.type} onChange={(e) => setFilter({ type: e.target.value })}>
            <option value="">All types</option>
            <option value="expense">Expenses</option>
            <option value="income">Income</option>
          </Form.Select>
        </div>
        <div className="col-6 col-md-3">
          <Form.Select aria-label="Filter by category" value={filters.category} onChange={(e) => setFilter({ category: e.target.value })}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Form.Select>
        </div>
        <div className="col-12 col-md-3">
          <Form.Select
            aria-label="Sort by"
            value={`${filters.sort}:${filters.order}`}
            onChange={(e) => {
              const [sort, order] = e.target.value.split(":");
              setFilter({ sort, order });
            }}
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </Form.Select>
        </div>
        <div className="col-6 col-md-3">
          <Form.Control type="date" aria-label="From date" value={filters.from} max={filters.to || undefined} onChange={(e) => setFilter({ from: e.target.value })} />
        </div>
        <div className="col-6 col-md-3">
          <Form.Control type="date" aria-label="To date" value={filters.to} min={filters.from || undefined} onChange={(e) => setFilter({ to: e.target.value })} />
        </div>
        <div className="col-12 col-md-3 d-flex align-items-center">
          {hasFilters && (
            <Button variant="link" className="p-0" onClick={clear}>Clear filters</Button>
          )}
        </div>
      </div>

      {(error || actionError) && <Alert variant="danger">{error || actionError}</Alert>}

      {loading ? (
        <p className="text-muted mb-0">Loading transactions…</p>
      ) : rows.length === 0 ? (
        <p className="text-muted mb-0">
          {hasFilters ? "No transactions match these filters." : "No transactions yet. Add your first one using the form."}
        </p>
      ) : (
        <>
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
                {rows.map((txn) => (
                  <tr key={txn._id}>
                    <td className="text-nowrap">{formatDate(txn.date)}</td>
                    <td className="text-nowrap">
                      <span className={`badge me-2 ${txn.type === "income" ? "bg-success" : "bg-danger"}`}>{txn.type}</span>
                      {txn.category}
                    </td>
                    <td className="text-muted">{txn.description}</td>
                    <td className={`text-end text-nowrap fw-semibold ${txn.type === "income" ? "text-success" : "text-danger"}`}>
                      {txn.type === "income" ? "+" : "−"}
                      {formatExact(txn.amount)}
                    </td>
                    <td className="text-end text-nowrap">
                      <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => setEditing(txn)} aria-label={`Edit ${txn.category} transaction`}>
                        Edit
                      </button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(txn)} aria-label={`Delete ${txn.category} transaction`}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="d-flex justify-content-between align-items-center mt-3">
            <span className="text-muted small">
              {total} transaction{total === 1 ? "" : "s"} · page {filters.page} of {pages}
            </span>
            <div>
              <Button size="sm" variant="outline-secondary" className="me-2" disabled={filters.page <= 1} onClick={() => onFiltersChange({ ...filters, page: filters.page - 1 })}>
                Previous
              </Button>
              <Button size="sm" variant="outline-secondary" disabled={filters.page >= pages} onClick={() => onFiltersChange({ ...filters, page: filters.page + 1 })}>
                Next
              </Button>
            </div>
          </div>
        </>
      )}

      <Modal show={Boolean(editing)} onHide={() => setEditing(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title as="h5">Edit transaction</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {editing && <TransactionForm card={false} initial={editing} categories={categories} onSaved={handleSaved} />}
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default TransactionExplorer;
