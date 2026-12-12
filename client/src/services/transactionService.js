import API from "./api";

/* ===============================
   TRANSACTIONS
================================= */

// Create Transaction (Income or Expense)
export const createExpense = (data) => {
  return API.post("/transactions", data);
};

// Get All Transactions
export const getExpenses = () => {
  return API.get("/transactions");
};

// Delete Transaction
export const deleteTransaction = (id) => {
  return API.delete(`/transactions/${id}`);
};


/* ===============================
   DASHBOARD (All-in-one)
================================= */

export const getDashboardData = () => {
  return API.get("/analytics/overview");
};
