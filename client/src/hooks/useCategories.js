import { useEffect, useState } from "react";
import { getCategories } from "../services/transactionService";

/** The user's distinct categories, for filters and suggestions. */
export const useCategories = (refreshKey) => {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let ignore = false;
    getCategories()
      .then((res) => !ignore && setCategories(res.data.data))
      .catch(() => {}); // suggestions are optional; the form still works without them
    return () => {
      ignore = true;
    };
  }, [refreshKey]);

  return categories;
};
