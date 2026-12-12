import { describe, it, expect } from "vitest";
import jwt from "jsonwebtoken";
import { api, useTestDb, registerUser } from "./helpers.js";

useTestDb();

describe("POST /api/auth/register", () => {
  it("creates a user, returns a token and never exposes the password hash", async () => {
    const res = await api().post("/api/auth/register").send({ name: "Ada", email: "Ada@Example.com", password: "password123" });

    expect(res.status).toBe(201);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.email).toBe("ada@example.com"); // normalised
    expect(res.body.data.user).not.toHaveProperty("passwordHash");
    expect(JSON.stringify(res.body)).not.toMatch(/\$2[aby]\$/); // no bcrypt hash anywhere
  });

  it("rejects a duplicate email with 409", async () => {
    await registerUser({ email: "dup@example.com" });
    const res = await api().post("/api/auth/register").send({ name: "Other", email: "DUP@example.com", password: "password123" });
    expect(res.status).toBe(409);
  });

  it.each([
    ["short password", { password: "short" }, "password"],
    ["bad email", { email: "not-an-email" }, "email"],
    ["missing name", { name: "" }, "name"],
    ["password over 72 chars", { password: "x".repeat(73) }, "password"],
  ])("rejects %s with 400", async (_label, patch, field) => {
    const res = await api().post("/api/auth/register").send({ name: "A", email: "a@example.com", password: "password123", ...patch });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain(field);
  });
});

describe("POST /api/auth/login", () => {
  it("returns a token for correct credentials", async () => {
    const { email, password } = await registerUser();
    const res = await api().post("/api/auth/login").send({ email, password });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
  });

  it("gives the same 401 for wrong password and unknown email", async () => {
    const { email } = await registerUser();
    const wrongPw = await api().post("/api/auth/login").send({ email, password: "wrong-password" });
    const unknown = await api().post("/api/auth/login").send({ email: "nobody@example.com", password: "password123" });
    expect(wrongPw.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrongPw.body.message).toBe(unknown.body.message); // no user enumeration
  });
});

describe("auth middleware", () => {
  it("GET /api/auth/me returns the current user", async () => {
    const { auth, email } = await registerUser();
    const res = await api().get("/api/auth/me").set("Authorization", auth);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(email);
  });

  it.each([
    ["no header", undefined],
    ["wrong scheme", "Basic abc"],
    ["garbage token", "Bearer not.a.jwt"],
  ])("rejects %s with 401", async (_label, header) => {
    const req = api().get("/api/transactions");
    if (header) req.set("Authorization", header);
    expect((await req).status).toBe(401);
  });

  it("rejects a token signed with a different secret", async () => {
    const forged = jwt.sign({ sub: "507f1f77bcf86cd799439011" }, "some-other-secret-some-other-secret!!");
    const res = await api().get("/api/transactions").set("Authorization", `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it("rejects an expired token", async () => {
    const expired = jwt.sign({ sub: "507f1f77bcf86cd799439011" }, process.env.JWT_SECRET, { expiresIn: -10 });
    const res = await api().get("/api/transactions").set("Authorization", `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });
});
