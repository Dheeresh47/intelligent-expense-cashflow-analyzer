import { describe, it, expect } from "vitest";
import { api, useTestDb, registerUser, validTransaction, daysAgo } from "./helpers.js";

useTestDb();

const add = (auth, body) => api().post("/api/transactions").set("Authorization", auth).send(validTransaction(body));
const flow = (auth, qs = "") => api().get(`/api/analytics/flow${qs}`).set("Authorization", auth);
const trend = (auth, qs) => api().get(`/api/analytics/category${qs}`).set("Authorization", auth);

describe("GET /api/analytics/flow", () => {
  it("returns an empty diagram for a new user", async () => {
    const { auth } = await registerUser();
    const res = await flow(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ nodes: [], links: [], balance: 0 });
  });

  it("builds nodes and links from the user's transactions", async () => {
    const { auth } = await registerUser();
    await add(auth, { type: "income", category: "Salary", amount: 1000, date: daysAgo(5) });
    await add(auth, { category: "Rent", amount: 300, date: daysAgo(4) });
    await add(auth, { category: "Food", amount: 100, date: daysAgo(3) });
    await add(auth, { category: "Food", amount: 50, date: daysAgo(2) });

    const { data } = (await flow(auth)).body;
    expect(data).toMatchObject({ totalIncome: 1000, totalExpenses: 450, balance: 550 });
    expect(data.nodes.find((n) => n.id === "out:Food").value).toBe(150);
    expect(data.links).toContainEqual({ source: "hub", target: "out:Food", value: 150 });
    expect(data.links).toContainEqual({ source: "hub", target: "savings", value: 550 });
  });

  it("respects the range filter", async () => {
    const { auth } = await registerUser();
    await add(auth, { category: "Recent", amount: 10, date: daysAgo(5) });
    await add(auth, { category: "Old", amount: 20, date: daysAgo(150) });

    const names = (res) => res.body.data.nodes.filter((n) => n.kind === "expense").map((n) => n.name).sort();
    expect(names(await flow(auth, "?range=1"))).toEqual(["Recent"]);
    expect(names(await flow(auth, "?range=all"))).toEqual(["Old", "Recent"]);
  });

  it("is isolated per user and requires auth", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    await add(alice.auth, { amount: 500 });

    expect((await flow(bob.auth)).body.data.nodes).toEqual([]);
    expect((await api().get("/api/analytics/flow")).status).toBe(401);
  });

  it("rejects an invalid range", async () => {
    const { auth } = await registerUser();
    expect((await flow(auth, "?range=7")).status).toBe(400);
  });
});

describe("GET /api/analytics/category", () => {
  it("returns totals, count, average and a gap-filled monthly series", async () => {
    const { auth } = await registerUser();
    const now = new Date();
    const twoMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 10)).toISOString().slice(0, 10);
    await add(auth, { category: "Food", amount: 100, date: twoMonthsAgo });
    await add(auth, { category: "Food", amount: 300, date: twoMonthsAgo });
    await add(auth, { category: "Food", amount: 50, date: daysAgo(0) });
    await add(auth, { category: "Rent", amount: 9999, date: daysAgo(0) }); // other category: excluded

    const { data } = (await trend(auth, "?name=Food")).body;
    expect(data).toMatchObject({ category: "Food", type: "expense", total: 450, count: 3, average: 150 });
    expect(data.monthly).toHaveLength(3); // two months ago, last month (filled), this month
    expect(data.monthly.map((m) => m.total)).toEqual([400, 0, 50]);
  });

  it("separates income from expense categories of the same name", async () => {
    const { auth } = await registerUser();
    await add(auth, { type: "income", category: "Refund", amount: 70, date: daysAgo(1) });
    await add(auth, { category: "Refund", amount: 20, date: daysAgo(1) });

    expect((await trend(auth, "?name=Refund&type=income")).body.data.total).toBe(70);
    expect((await trend(auth, "?name=Refund")).body.data.total).toBe(20);
  });

  it("returns an empty result for an unknown category", async () => {
    const { auth } = await registerUser();
    const { data } = (await trend(auth, "?name=Nope")).body;
    expect(data).toMatchObject({ total: 0, count: 0, average: 0, monthly: [] });
  });

  it("validates input, isolates users and requires auth", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    await add(alice.auth, { category: "Food", amount: 100, date: daysAgo(1) });

    expect((await trend(alice.auth, "")).status).toBe(400); // name required
    expect((await trend(alice.auth, "?name=Food&type=gift")).status).toBe(400);
    expect((await trend(bob.auth, "?name=Food")).body.data.total).toBe(0);
    expect((await api().get("/api/analytics/category?name=Food")).status).toBe(401);
  });
});
