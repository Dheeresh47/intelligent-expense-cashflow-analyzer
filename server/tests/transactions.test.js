import { describe, it, expect } from "vitest";
import { api, useTestDb, registerUser, validTransaction } from "./helpers.js";

useTestDb();

const create = (auth, body) => api().post("/api/transactions").set("Authorization", auth).send(body);

describe("POST /api/transactions", () => {
  it("creates a transaction owned by the token's user, ignoring a spoofed userId", async () => {
    const { auth, user } = await registerUser();
    const res = await create(auth, { ...validTransaction(), userId: "507f1f77bcf86cd799439011" });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ amount: 250.5, type: "expense", category: "Food", userId: user._id });
  });

  it("rounds amounts to 2 decimals and trims text", async () => {
    const { auth } = await registerUser();
    const res = await create(auth, validTransaction({ amount: "10.456", category: "  Rent  " }));
    expect(res.status).toBe(201);
    expect(res.body.data.amount).toBe(10.46);
    expect(res.body.data.category).toBe("Rent");
  });

  it.each([
    ["zero amount", { amount: 0 }, "amount"],
    ["negative amount", { amount: -5 }, "amount"],
    ["non-numeric amount", { amount: "abc" }, "amount"],
    ["unknown type", { type: "gift" }, "type"],
    ["empty category", { category: "   " }, "category"],
    ["invalid date", { date: "not-a-date" }, "date"],
    ["future date", { date: "2999-01-01" }, "date"],
    ["huge amount", { amount: 1e12 }, "amount"],
  ])("rejects %s with 400", async (_label, patch, field) => {
    const { auth } = await registerUser();
    const res = await create(auth, validTransaction(patch));
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.map((e) => e.field)).toContain(field);
  });

  it("returns 400 for malformed JSON", async () => {
    const { auth } = await registerUser();
    const res = await api().post("/api/transactions").set("Authorization", auth).set("Content-Type", "application/json").send("{bad");
    expect(res.status).toBe(400);
  });
});

describe("GET /api/transactions", () => {
  it("lists newest first and filters by type", async () => {
    const { auth } = await registerUser();
    await create(auth, validTransaction({ date: "2026-01-01", category: "Old" }));
    await create(auth, validTransaction({ date: "2026-02-01", category: "New" }));
    await create(auth, validTransaction({ type: "income", category: "Salary" }));

    const all = await api().get("/api/transactions").set("Authorization", auth);
    expect(all.body.count).toBe(3);
    expect(all.body.data[0].date >= all.body.data[1].date).toBe(true);

    const income = await api().get("/api/transactions?type=income").set("Authorization", auth);
    expect(income.body.data.map((t) => t.category)).toEqual(["Salary"]);
  });

  it("rejects an invalid type filter", async () => {
    const { auth } = await registerUser();
    expect((await api().get("/api/transactions?type=x").set("Authorization", auth)).status).toBe(400);
  });

  it("only returns the caller's own transactions", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    await create(alice.auth, validTransaction());

    const res = await api().get("/api/transactions").set("Authorization", bob.auth);
    expect(res.body.count).toBe(0);
  });
});

describe("DELETE /api/transactions/:id", () => {
  it("deletes the caller's transaction", async () => {
    const { auth } = await registerUser();
    const { body } = await create(auth, validTransaction());

    const del = await api().delete(`/api/transactions/${body.data._id}`).set("Authorization", auth);
    expect(del.status).toBe(200);
    expect((await api().get("/api/transactions").set("Authorization", auth)).body.count).toBe(0);
  });

  it("returns 404 when deleting another user's transaction, and leaves it intact", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    const { body } = await create(alice.auth, validTransaction());

    const del = await api().delete(`/api/transactions/${body.data._id}`).set("Authorization", bob.auth);
    expect(del.status).toBe(404);
    expect((await api().get("/api/transactions").set("Authorization", alice.auth)).body.count).toBe(1);
  });

  it("returns 400 for a malformed id and 404 for an unknown one", async () => {
    const { auth } = await registerUser();
    expect((await api().delete("/api/transactions/abc").set("Authorization", auth)).status).toBe(400);
    expect((await api().delete("/api/transactions/507f1f77bcf86cd799439099").set("Authorization", auth)).status).toBe(404);
  });
});

describe("misc", () => {
  it("serves /api/health without auth and 404s unknown routes in the standard shape", async () => {
    expect((await api().get("/api/health")).body).toEqual({ success: true, status: "ok" });
    const res = await api().get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
