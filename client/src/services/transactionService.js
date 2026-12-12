import API from "./api";

// Create a transaction (income or expense)
export const createExpense = (data) => API.post("/transactions", data);

// Search, filter, sort and page the signed-in user's transactions
export const getExpenses = (params) => API.get("/transactions", { params });

export const getCategories = () => API.get("/transactions/categories");

export const updateTransaction = (id, data) => API.put(`/transactions/${id}`, data);

export const deleteTransaction = (id) => API.delete(`/transactions/${id}`);

// Totals, trend and category breakdown; range is "all" or a number of months
export const getDashboardData = (range = "all") =>
  API.get("/analytics/overview", { params: { range } });
