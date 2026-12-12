import { describe, it, expect } from "vitest";
import { api, useTestDb, registerUser, validTransaction, daysAgo } from "./helpers.js";

useTestDb();

const add = (auth, body) => api().post("/api/transactions").set("Authorization", auth).send(validTransaction(body));
const overview = (auth, qs = "") => api().get(`/api/analytics/overview${qs}`).set("Authorization", auth);

describe("GET /api/analytics/overview", () => {
  it("returns zeros for a user with no data", async () => {
    const { auth } = await registerUser();
    const res = await overview(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ totalIncome: 0, totalExpenses: 0, balance: 0, savingsRate: 0, monthlyTrend: [], expenseByCategory: [] });
  });

  it("computes totals, balance and savings rate", async () => {
    const { auth } = await registerUser();
    await add(auth, { type: "income", amount: 1000, category: "Salary", date: daysAgo(5) });
    await add(auth, { type: "expense", amount: 250, category: "Food", date: daysAgo(4) });

    const { data } = (await overview(auth)).body;
    expect(data.totalIncome).toBe(1000);
    expect(data.totalExpenses).toBe(250);
    expect(data.balance).toBe(750);
    expect(data.savingsRate).toBe(75);
  });

  it("groups expenses by category, largest first, excluding income", async () => {
    const { auth } = await registerUser();
    await add(auth, { amount: 100, category: "Food", date: daysAgo(3) });
    await add(auth, { amount: 300, category: "Rent", date: daysAgo(3) });
    await add(auth, { amount: 50, category: "Food", date: daysAgo(2) });
    await add(auth, { type: "income", amount: 999, category: "Salary", date: daysAgo(2) });

    const { expenseByCategory } = (await overview(auth)).body.data;
    expect(expenseByCategory.map((c) => [c._id, c.total])).toEqual([["Rent", 300], ["Food", 150]]);
  });

  it("builds a month-sorted trend of income vs expense", async () => {
    const { auth } = await registerUser();
    await add(auth, { type: "income", amount: 500, date: "2026-01-10" });
    await add(auth, { type: "expense", amount: 200, date: "2026-01-20" });
    await add(auth, { type: "expense", amount: 80, date: "2026-02-03" });

    const { monthlyTrend } = (await overview(auth)).body.data;
    expect(monthlyTrend).toEqual([
      { month: "2026-01", income: 500, expense: 200 },
      { month: "2026-02", income: 0, expense: 80 },
    ]);
  });

  it("limits results to the requested range in months", async () => {
    const { auth } = await registerUser();
    await add(auth, { amount: 10, date: daysAgo(10) });
    await add(auth, { amount: 20, date: daysAgo(120) });

    expect((await overview(auth, "?range=1")).body.data.totalExpenses).toBe(10);
    expect((await overview(auth, "?range=6")).body.data.totalExpenses).toBe(30);
    expect((await overview(auth, "?range=all")).body.data.totalExpenses).toBe(30);
  });

  it("rejects an invalid range", async () => {
    const { auth } = await registerUser();
    expect((await overview(auth, "?range=abc")).status).toBe(400);
  });

  it("never includes another user's data", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    await add(alice.auth, { amount: 777, date: daysAgo(1) });

    expect((await overview(bob.auth)).body.data.totalExpenses).toBe(0);
  });

  it("requires authentication", async () => {
    expect((await api().get("/api/analytics/overview")).status).toBe(401);
  });
});
