import { describe, it, expect } from "vitest";
import { buildFlow, MAX_NODES } from "../services/flow.js";
import { addMonths, monthRange } from "../utils/months.js";

const rows = (obj) => Object.entries(obj).map(([category, total]) => ({ category, total }));
const inflow = (flow, id) => flow.links.filter((l) => l.target === id).reduce((s, l) => s + l.value, 0);
const outflow = (flow, id) => flow.links.filter((l) => l.source === id).reduce((s, l) => s + l.value, 0);

describe("buildFlow", () => {
  it("returns an empty diagram when there is no data", () => {
    expect(buildFlow([], [])).toEqual({ nodes: [], links: [], totalIncome: 0, totalExpenses: 0, balance: 0 });
  });

  it("routes surplus income to a Saved node, and the hub balances", () => {
    const flow = buildFlow(rows({ Salary: 1000 }), rows({ Rent: 400, Food: 200 }));

    expect(flow).toMatchObject({ totalIncome: 1000, totalExpenses: 600, balance: 400 });
    expect(flow.nodes.map((n) => n.id).sort()).toEqual(["hub", "in:Salary", "out:Food", "out:Rent", "savings"]);
    expect(flow.links).toContainEqual({ source: "hub", target: "savings", value: 400 });
    expect(inflow(flow, "hub")).toBe(1000);
    expect(outflow(flow, "hub")).toBe(1000);
  });

  it("adds a Shortfall source when spending exceeds income, and still balances", () => {
    const flow = buildFlow(rows({ Salary: 500 }), rows({ Rent: 400, Food: 300 }));

    expect(flow.balance).toBe(-200);
    expect(flow.nodes.find((n) => n.id === "deficit")).toMatchObject({ kind: "deficit", value: 200 });
    expect(flow.nodes.some((n) => n.id === "savings")).toBe(false);
    expect(inflow(flow, "hub")).toBe(700);
    expect(outflow(flow, "hub")).toBe(700);
  });

  it("handles expenses only and income only", () => {
    const onlyExpense = buildFlow([], rows({ Rent: 100 }));
    expect(onlyExpense.links).toEqual([
      { source: "deficit", target: "hub", value: 100 },
      { source: "hub", target: "out:Rent", value: 100 },
    ]);

    const onlyIncome = buildFlow(rows({ Salary: 100 }), []);
    expect(onlyIncome.links).toEqual([
      { source: "in:Salary", target: "hub", value: 100 },
      { source: "hub", target: "savings", value: 100 },
    ]);
  });

  it("never emits a zero-value link", () => {
    const flow = buildFlow(rows({ Salary: 100 }), rows({ Rent: 100 })); // exactly break-even
    expect(flow.links.every((l) => l.value > 0)).toBe(true);
    expect(flow.nodes.some((n) => n.id === "savings" || n.id === "deficit")).toBe(false);
  });

  it("merges the smallest categories into Other once there are too many", () => {
    const many = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`C${i}`, 100 - i])); // C0 largest
    const flow = buildFlow([], rows(many));

    const expenseNodes = flow.nodes.filter((n) => n.kind === "expense");
    expect(expenseNodes).toHaveLength(MAX_NODES);
    const other = expenseNodes.find((n) => n.grouped);
    expect(other).toMatchObject({ name: `Other (${12 - (MAX_NODES - 1)})`, grouped: 12 - (MAX_NODES - 1) });
    // Nothing is lost by merging.
    expect(expenseNodes.reduce((s, n) => s + n.value, 0)).toBe(Object.values(many).reduce((s, v) => s + v, 0));
    expect(expenseNodes.some((n) => n.name === "C0")).toBe(true);
    expect(expenseNodes.some((n) => n.name === "C11")).toBe(false);
  });

  it("keeps same-named income and expense categories as separate nodes", () => {
    const flow = buildFlow(rows({ Refund: 50 }), rows({ Refund: 20 }));
    expect(flow.nodes.map((n) => n.id)).toEqual(expect.arrayContaining(["in:Refund", "out:Refund"]));
  });
});

describe("month helpers", () => {
  it("adds months across year boundaries", () => {
    expect(addMonths("2026-11", 3)).toBe("2027-02");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
  });

  it("builds an inclusive month range", () => {
    expect(monthRange("2025-11", "2026-02")).toEqual(["2025-11", "2025-12", "2026-01", "2026-02"]);
    expect(monthRange("2026-03", "2026-03")).toEqual(["2026-03"]);
  });
});
