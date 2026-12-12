import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CashflowForecast from "./CashflowForecast";
import { getForecast } from "../services/transactionService";

vi.mock("../services/transactionService", () => ({ getForecast: vi.fn() }));

const sufficient = {
  sufficient: true, monthsUsed: 5, minMonths: 3, horizon: 3, method: "linear-regression",
  fit: { income: { slope: 10, r2: 0.95 }, expense: { slope: 0, r2: 1 } },
  history: [
    { month: "2026-01", income: 100000, expense: 40000, net: 60000 },
    { month: "2026-02", income: 110000, expense: 40000, net: 70000 },
  ],
  projection: [
    { month: "2026-06", income: 150000, expense: 40000, net: 110000 },
    { month: "2026-07", income: 160000, expense: 40000, net: 120000 },
  ],
};
const respond = (data) => getForecast.mockResolvedValue({ data: { data } });

beforeEach(() => {
  vi.clearAllMocks();
  respond(sufficient);
});

describe("CashflowForecast", () => {
  it("shows the projected next month and the average net", async () => {
    render(<CashflowForecast refreshKey={0} />);

    expect(await screen.findByText("₹1,10,000")).toBeInTheDocument(); // projected net
    expect(screen.getByText("Projected net, Jun 26")).toBeInTheDocument();
    expect(screen.getByText("₹65,000")).toBeInTheDocument(); // average of 60k and 70k
    expect(getForecast).toHaveBeenCalledWith(3);
  });

  it("labels the projection as an estimate and explains the method", async () => {
    render(<CashflowForecast refreshKey={0} />);
    expect(await screen.findByText(/Estimate, not a prediction/)).toBeInTheDocument();
    expect(screen.getByText(/least squares/)).toBeInTheDocument();
    expect(screen.getByText(/R² 0.95/)).toBeInTheDocument();
  });

  it("requests a longer projection when asked", async () => {
    render(<CashflowForecast refreshKey={0} />);
    await screen.findByText(/Estimate, not a prediction/);

    await userEvent.selectOptions(screen.getByLabelText("Projection length"), "6");

    await waitFor(() => expect(getForecast).toHaveBeenLastCalledWith(6));
  });

  it("warns when the data is too irregular to trust", async () => {
    respond({ ...sufficient, fit: { income: { slope: 0, r2: 0.02 }, expense: { slope: 0, r2: 0.9 } } });
    render(<CashflowForecast refreshKey={0} />);
    expect(await screen.findByText(/varies a lot from month to month/)).toBeInTheDocument();
  });

  it("does not warn for steady data", async () => {
    render(<CashflowForecast refreshKey={0} />);
    await screen.findByText(/Estimate, not a prediction/);
    expect(screen.queryByText(/varies a lot/)).not.toBeInTheDocument();
  });

  it("explains what is missing when there is not enough history", async () => {
    respond({ sufficient: false, monthsUsed: 1, minMonths: 3, history: [], projection: [] });
    render(<CashflowForecast refreshKey={0} />);

    expect(await screen.findByText("Not enough history to project yet")).toBeInTheDocument();
    expect(screen.getByText(/at least 3 complete months/)).toBeInTheDocument();
    expect(screen.getByText(/You have 1/)).toBeInTheDocument();
  });

  it("shows the error when loading fails", async () => {
    getForecast.mockRejectedValue({ request: {} });
    render(<CashflowForecast refreshKey={0} />);
    expect(await screen.findByText("Cannot reach the server")).toBeInTheDocument();
  });
});
