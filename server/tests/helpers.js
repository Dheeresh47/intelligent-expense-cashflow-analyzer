import mongoose from "mongoose";
import request from "supertest";
import { inject, beforeAll, afterAll, beforeEach } from "vitest";
import app from "../app.js";

/** Connect to the shared in-memory DB and wipe it between tests. */
export const useTestDb = () => {
  beforeAll(async () => {
    await mongoose.connect(inject("mongoUri"), { dbName: `test_${Date.now()}_${Math.random().toString(36).slice(2)}` });
    await mongoose.connection.syncIndexes?.();
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  });
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.models).map((m) => m.deleteMany({})));
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
};

export const api = () => request(app);

/** Register a user and return { token, user, auth } where auth is the header value. */
export const registerUser = async (overrides = {}) => {
  const body = { name: "Test User", email: `u${Math.random().toString(36).slice(2)}@example.com`, password: "password123", ...overrides };
  const res = await api().post("/api/auth/register").send(body);
  return { ...res.body.data, auth: `Bearer ${res.body.data.token}`, email: body.email, password: body.password };
};

export const validTransaction = (overrides = {}) => ({
  type: "expense",
  amount: 250.5,
  category: "Food",
  description: "Lunch",
  date: "2026-01-15",
  ...overrides,
});

export const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
