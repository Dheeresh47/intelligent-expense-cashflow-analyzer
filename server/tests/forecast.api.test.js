import { describe, it, expect } from "vitest";
import { api, useTestDb, registerUser, validTransaction } from "./helpers.js";

useTestDb();

// A date on day 10 of the month `monthsAgo` months back (UTC).
const inMonth = (monthsAgo) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, 10)).toISOString().slice(0, 10);
};
const keyFor = (monthsAgo) => inMonth(monthsAgo).slice(0, 7);

const add = (auth, body) => api().post("/api/transactions").set("Authorization", auth).send(validTransaction(body));
const forecast = (auth, qs = "") => api().get(`/api/analytics/forecast${qs}`).set("Authorization", auth);

const seedFourMonths = async (auth) => {
  for (let i = 4; i >= 1; i--) {
    await add(auth, { type: "income", category: "Salary", amount: 1000 + (4 - i) * 100, date: inMonth(i) });
    await add(auth, { type: "expense", category: "Rent", amount: 400, date: inMonth(i) });
  }
};

describe("GET /api/analytics/forecast", () => {
  it("says it needs more data for a new user", async () => {
    const { auth } = await registerUser();
    const res = await forecast(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ sufficient: false, monthsUsed: 0, minMonths: 3, projection: [] });
  });

  it("returns monthly history and a projection from the current month onward", async () => {
    const { auth } = await registerUser();
    await seedFourMonths(auth);

    const { data } = (await forecast(auth)).body;
    expect(data.sufficient).toBe(true);
    expect(data.monthsUsed).toBe(4);
    expect(data.history.map((h) => h.month)).toEqual([keyFor(4), keyFor(3), keyFor(2), keyFor(1)]);
    expect(data.history[0]).toEqual({ month: keyFor(4), income: 1000, expense: 400, net: 600 });
    // Income rises 100 a month, so the next three months follow the line.
    expect(data.projection.map((p) => [p.month, p.income, p.expense])).toEqual([
      [keyFor(0), 1400, 400],
      [keyFor(-1), 1500, 400],
      [keyFor(-2), 1600, 400],
    ]);
    expect(data.fit.income.r2).toBe(1);
  });

  it("honours the horizon", async () => {
    const { auth } = await registerUser();
    await seedFourMonths(auth);
    expect((await forecast(auth, "?horizon=6")).body.data.projection).toHaveLength(6);
    expect((await forecast(auth, "?horizon=1")).body.data.projection).toHaveLength(1);
  });

  it("leaves the partial current month out of the history", async () => {
    const { auth } = await registerUser();
    await seedFourMonths(auth);
    await add(auth, { type: "expense", category: "Big", amount: 999999, date: new Date().toISOString().slice(0, 10) });

    const { data } = (await forecast(auth)).body;
    expect(data.history.map((h) => h.month)).not.toContain(keyFor(0));
    expect(data.projection[0].expense).toBe(400);
  });

  it("is isolated per user and requires auth", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    await seedFourMonths(alice.auth);

    expect((await forecast(bob.auth)).body.data.sufficient).toBe(false);
    expect((await api().get("/api/analytics/forecast")).status).toBe(401);
  });

  it.each(["?horizon=0", "?horizon=7", "?horizon=abc"])("rejects %s with 400", async (qs) => {
    const { auth } = await registerUser();
    expect((await forecast(auth, qs)).status).toBe(400);
  });
});
