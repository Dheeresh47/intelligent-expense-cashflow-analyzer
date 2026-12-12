import { useEffect, useState } from "react";
import { getDashboardData } from "../services/transactionService";
import { errorMessage } from "../services/api";

/** Loads analytics for a range; refetches when `range` or `refreshKey` changes. */
export const useDashboard = (range, refreshKey) => {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  useEffect(() => {
    let ignore = false; // drop responses from superseded requests
    getDashboardData(range)
      .then((res) => !ignore && setState({ data: res.data.data, loading: false, error: null }))
      .catch((err) =>
        !ignore &&
        setState((prev) => ({ ...prev, loading: false, error: errorMessage(err, "Failed to load dashboard data.") }))
      );
    return () => {
      ignore = true;
    };
  }, [range, refreshKey]);

  return state;
};
