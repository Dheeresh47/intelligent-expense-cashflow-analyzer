// Shared Recharts styling so every chart matches the dark theme.
export const COLORS = {
  income: "#34d399",
  expense: "#fb7185",
  accent: "#7c83ff",
  amber: "#fbbf24",
  hub: "#64748b",
  text: "#e6eaf5",
  muted: "#8b97b3",
};

export const PALETTE = ["#7c83ff", "#34d399", "#fb7185", "#fbbf24", "#38bdf8", "#a78bfa", "#f472b6", "#2dd4bf"];

export const GRID = { stroke: "rgba(148, 163, 184, 0.12)", strokeDasharray: "3 3", vertical: false };

export const AXIS = {
  tick: { fill: COLORS.muted, fontSize: 12 },
  axisLine: { stroke: "rgba(148, 163, 184, 0.2)" },
  tickLine: false,
};

export const TOOLTIP = {
  contentStyle: {
    background: "#0d1528",
    border: "1px solid rgba(148, 163, 184, 0.2)",
    borderRadius: 10,
    color: COLORS.text,
  },
  labelStyle: { color: COLORS.muted },
  itemStyle: { color: COLORS.text },
  cursor: { stroke: "rgba(148, 163, 184, 0.25)" },
};

export const LEGEND = { wrapperStyle: { color: COLORS.muted, fontSize: 12 } };
