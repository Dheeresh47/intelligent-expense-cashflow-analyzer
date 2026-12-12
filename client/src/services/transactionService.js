import API from "./api";

// Create a transaction (income or expense)
export const createExpense = (data) => API.post("/transactions", data);

// List the signed-in user's transactions
export const getExpenses = () => API.get("/transactions");

export const deleteTransaction = (id) => API.delete(`/transactions/${id}`);

// Totals, trend and category breakdown; range is "all" or a number of months
export const getDashboardData = (range = "all") =>
  API.get("/analytics/overview", { params: { range } });
