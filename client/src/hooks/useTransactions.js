import { useEffect, useState } from "react";
import { getExpenses } from "../services/transactionService";
import { errorMessage } from "../services/api";

/** Drop empty filter values so they aren't sent as empty query params. */
export const toParams = (filters) =>
  Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== "" && v !== undefined && v !== null));

/** Loads one page of transactions; refetches when the filters or `refreshKey` change. */
export const useTransactions = (filters, refreshKey) => {
  const [state, setState] = useState({ rows: [], total: 0, pages: 1, loading: true, error: null });
  const key = JSON.stringify(filters);

  useEffect(() => {
    let ignore = false;
    getExpenses(toParams(JSON.parse(key)))
      .then((res) => {
        if (ignore) return;
        const { data, total, pages } = res.data;
        setState({ rows: data, total, pages, loading: false, error: null });
      })
      .catch((err) => {
        if (ignore) return;
        setState((prev) => ({ ...prev, loading: false, error: errorMessage(err, "Failed to load transactions.") }));
      });
    return () => {
      ignore = true;
    };
  }, [key, refreshKey]);

  return state;
};
