import { describe, it, expect } from "vitest";
import { api, useTestDb, registerUser, validTransaction } from "./helpers.js";

useTestDb();

const add = (auth, body) => api().post("/api/transactions").set("Authorization", auth).send(validTransaction(body));
const list = (auth, qs = "") => api().get(`/api/transactions${qs}`).set("Authorization", auth);

const seed = async (auth) => {
  await add(auth, { category: "Food", description: "Pizza night", amount: 600, date: "2026-01-05" });
  await add(auth, { category: "Food", description: "Groceries", amount: 1800, date: "2026-01-20" });
  await add(auth, { category: "Rent", description: "January rent", amount: 15000, date: "2026-01-01" });
  await add(auth, { category: "Transport", description: "Metro card", amount: 400, date: "2026-02-03" });
  await add(auth, { type: "income", category: "Salary", description: "Pay", amount: 50000, date: "2026-01-31" });
};

describe("GET /api/transactions: search and filters", () => {
  it("searches category and description case-insensitively", async () => {
    const { auth } = await registerUser();
    await seed(auth);

    const byDescription = await list(auth, "?q=PIZZA");
    expect(byDescription.body.data.map((t) => t.description)).toEqual(["Pizza night"]);

    const byCategory = await list(auth, "?q=trans");
    expect(byCategory.body.data.map((t) => t.category)).toEqual(["Transport"]);
  });

  it("treats regex characters in the search text literally", async () => {
    const { auth } = await registerUser();
    await seed(auth);
    await add(auth, { description: "50% off (sale)", category: "Shopping" });

    expect((await list(auth, "?q=(sale)")).body.total).toBe(1);
    expect((await list(auth, `?q=${encodeURIComponent(".*")}`)).body.total).toBe(0);
    expect((await list(auth, `?q=${encodeURIComponent("(")}`)).status).toBe(200);
  });

  it("filters by exact category and by type", async () => {
    const { auth } = await registerUser();
    await seed(auth);

    expect((await list(auth, "?category=Food")).body.total).toBe(2);
    expect((await list(auth, "?type=income")).body.data.map((t) => t.category)).toEqual(["Salary"]);
  });

  it("filters by inclusive date range", async () => {
    const { auth } = await registerUser();
    await seed(auth);

    const res = await list(auth, "?from=2026-01-05&to=2026-01-31");
    // Jan 5 and Jan 31 are both included.
    expect(res.body.data.map((t) => t.description).sort()).toEqual(["Groceries", "Pay", "Pizza night"].sort());
  });

  it("filters by amount range", async () => {
    const { auth } = await registerUser();
    await seed(auth);

    const res = await list(auth, "?minAmount=500&maxAmount=2000");
    expect(res.body.data.map((t) => t.amount).sort((a, b) => a - b)).toEqual([600, 1800]);
  });

  it("combines filters with AND", async () => {
    const { auth } = await registerUser();
    await seed(auth);
    const res = await list(auth, "?category=Food&minAmount=1000");
    expect(res.body.data.map((t) => t.description)).toEqual(["Groceries"]);
  });

  it.each([
    ["from after to", "?from=2026-02-01&to=2026-01-01", "from"],
    ["minAmount above maxAmount", "?minAmount=10&maxAmount=5", "minAmount"],
    ["bad date", "?from=nope", "from"],
    ["limit too large", "?limit=1000", "limit"],
    ["page zero", "?page=0", "page"],
    ["bad sort", "?sort=color", "sort"],
  ])("rejects %s with 400", async (_label, qs, field) => {
    const { auth } = await registerUser();
    const res = await list(auth, qs);
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain(field);
  });
});

describe("GET /api/transactions: sorting and paging", () => {
  it("sorts by amount in both directions", async () => {
    const { auth } = await registerUser();
    await seed(auth);

    const asc = (await list(auth, "?sort=amount&order=asc")).body.data.map((t) => t.amount);
    const desc = (await list(auth, "?sort=amount&order=desc")).body.data.map((t) => t.amount);
    expect(asc).toEqual([400, 600, 1800, 15000, 50000]);
    expect(desc).toEqual([50000, 15000, 1800, 600, 400]);
  });

  it("pages results and reports totals", async () => {
    const { auth } = await registerUser();
    await seed(auth); // 5 transactions

    const p1 = (await list(auth, "?limit=2&page=1&sort=amount&order=asc")).body;
    const p3 = (await list(auth, "?limit=2&page=3&sort=amount&order=asc")).body;

    expect(p1).toMatchObject({ count: 2, total: 5, page: 1, pages: 3 });
    expect(p1.data.map((t) => t.amount)).toEqual([400, 600]);
    expect(p3.data.map((t) => t.amount)).toEqual([50000]);
  });

  it("never repeats or skips rows across pages, even when sort values tie", async () => {
    const { auth } = await registerUser();
    for (let i = 0; i < 7; i++) await add(auth, { amount: 100, description: `same-${i}` });

    const seen = [];
    for (const page of [1, 2, 3, 4]) {
      const res = await list(auth, `?limit=2&page=${page}&sort=amount`);
      seen.push(...res.body.data.map((t) => t._id));
    }
    expect(seen).toHaveLength(7);
    expect(new Set(seen).size).toBe(7);
  });

  it("returns an empty page beyond the last one, with pages >= 1", async () => {
    const { auth } = await registerUser();
    const res = await list(auth, "?page=5");
    expect(res.body).toMatchObject({ count: 0, total: 0, pages: 1, data: [] });
  });

  it("only searches the caller's own data", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    await seed(alice.auth);
    expect((await list(bob.auth, "?q=pizza")).body.total).toBe(0);
  });
});

describe("GET /api/transactions/categories", () => {
  it("returns the caller's distinct categories alphabetically", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    await seed(alice.auth);
    await add(bob.auth, { category: "Secret" });

    const res = await api().get("/api/transactions/categories").set("Authorization", alice.auth);
    expect(res.body.data).toEqual(["Food", "Rent", "Salary", "Transport"]);
  });
});

describe("PUT /api/transactions/:id", () => {
  it("updates the caller's transaction and returns the new version", async () => {
    const { auth } = await registerUser();
    const { body } = await add(auth, { amount: 100, category: "Food" });

    const res = await api()
      .put(`/api/transactions/${body.data._id}`)
      .set("Authorization", auth)
      .send(validTransaction({ amount: 250, category: "Dining", description: "Edited" }));

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ _id: body.data._id, amount: 250, category: "Dining", description: "Edited" });
    expect((await list(auth)).body.total).toBe(1); // edited, not duplicated
  });

  it("validates the body like create does", async () => {
    const { auth } = await registerUser();
    const { body } = await add(auth);
    const res = await api().put(`/api/transactions/${body.data._id}`).set("Authorization", auth).send(validTransaction({ amount: -1 }));
    expect(res.status).toBe(400);
  });

  it("cannot change the owner, and 404s on another user's transaction", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    const { body } = await add(alice.auth, { amount: 100 });

    const attempt = await api()
      .put(`/api/transactions/${body.data._id}`)
      .set("Authorization", bob.auth)
      .send(validTransaction({ amount: 999 }));
    expect(attempt.status).toBe(404);

    const own = await api()
      .put(`/api/transactions/${body.data._id}`)
      .set("Authorization", alice.auth)
      .send({ ...validTransaction({ amount: 120 }), userId: bob.user._id });
    expect(own.body.data.userId).toBe(alice.user._id);
    expect((await list(alice.auth)).body.data[0].amount).toBe(120);
  });

  it("returns 400 for a malformed id and 404 for an unknown one", async () => {
    const { auth } = await registerUser();
    expect((await api().put("/api/transactions/abc").set("Authorization", auth).send(validTransaction())).status).toBe(400);
    expect((await api().put("/api/transactions/507f1f77bcf86cd799439099").set("Authorization", auth).send(validTransaction())).status).toBe(404);
  });
});
