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

// Sankey data: income categories -> cashflow -> expense categories / savings
export const getMoneyFlow = (range = "all") => API.get("/analytics/flow", { params: { range } });

// One category over time: totals and a monthly series
export const getCategoryTrend = (params) => API.get("/analytics/category", { params });

// Monthly cashflow history plus a linear-trend projection (horizon: 1-6 months)
export const getForecast = (horizon = 3) => API.get("/analytics/forecast", { params: { horizon } });
