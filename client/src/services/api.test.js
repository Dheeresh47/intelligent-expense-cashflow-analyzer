import { describe, it, expect, beforeEach } from "vitest";
import API, { errorMessage, TOKEN_KEY } from "./api";

describe("errorMessage", () => {
  it("prefers the first field error from the API", () => {
    const err = { response: { data: { message: "Validation failed", errors: [{ field: "amount", message: "amount must be greater than 0" }] } } };
    expect(errorMessage(err)).toBe("amount: amount must be greater than 0");
  });

  it("falls back to the API message", () => {
    expect(errorMessage({ response: { data: { message: "Invalid email or password" } } })).toBe("Invalid email or password");
  });

  it("reports an unreachable server when there was no response", () => {
    expect(errorMessage({ request: {} })).toBe("Cannot reach the server");
  });

  it("uses the fallback for anything else", () => {
    expect(errorMessage({}, "Oops")).toBe("Oops");
  });
});

describe("request interceptor", () => {
  beforeEach(() => localStorage.clear());

  const run = async () => {
    const handler = API.interceptors.request.handlers[0].fulfilled;
    return handler({ headers: {} });
  };

  it("adds the bearer token when one is stored", async () => {
    localStorage.setItem(TOKEN_KEY, "abc123");
    expect((await run()).headers.Authorization).toBe("Bearer abc123");
  });

  it("sends no Authorization header when logged out", async () => {
    expect((await run()).headers.Authorization).toBeUndefined();
  });
});
