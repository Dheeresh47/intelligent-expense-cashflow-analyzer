import { useEffect, useState } from "react";
import { getForecast } from "../services/transactionService";
import { errorMessage } from "../services/api";

/** Cashflow history and projection; refetches when `horizon` or `refreshKey` changes. */
export const useForecast = (horizon, refreshKey) => {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  useEffect(() => {
    let ignore = false;
    getForecast(horizon)
      .then((res) => !ignore && setState({ data: res.data.data, loading: false, error: null }))
      .catch((err) =>
        !ignore &&
        setState((prev) => ({ ...prev, loading: false, error: errorMessage(err, "Failed to load forecast.") }))
      );
    return () => {
      ignore = true;
    };
  }, [horizon, refreshKey]);

  return state;
};
