import { describe, it, expect } from "vitest";
import { rangeStart } from "./ranges";

describe("rangeStart", () => {
  it("has no start for all time", () => {
    expect(rangeStart("all")).toBe("");
    expect(rangeStart(undefined)).toBe("");
  });

  it("returns a date the right number of months back", () => {
    const start = new Date(rangeStart("3"));
    const expected = new Date();
    expected.setMonth(expected.getMonth() - 3);
    expect(Math.abs(start - expected)).toBeLessThan(2 * 864e5); // same day, give or take timezone
  });
});
