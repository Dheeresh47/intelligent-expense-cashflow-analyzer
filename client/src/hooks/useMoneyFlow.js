import { useEffect, useState } from "react";
import { getMoneyFlow } from "../services/transactionService";
import { errorMessage } from "../services/api";

/** Sankey data for a range; refetches when `range` or `refreshKey` changes. */
export const useMoneyFlow = (range, refreshKey) => {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  useEffect(() => {
    let ignore = false;
    getMoneyFlow(range)
      .then((res) => !ignore && setState({ data: res.data.data, loading: false, error: null }))
      .catch((err) =>
        !ignore &&
        setState((prev) => ({ ...prev, loading: false, error: errorMessage(err, "Failed to load money flow.") }))
      );
    return () => {
      ignore = true;
    };
  }, [range, refreshKey]);

  return state;
};
