import { useMemo, useState, useCallback } from "react";
import { Alert } from "react-bootstrap";
import { Sankey, Tooltip, ResponsiveContainer } from "recharts";
import CategoryDetail from "./CategoryDetail";
import { useMoneyFlow } from "../hooks/useMoneyFlow";
import { formatCurrency } from "../utils/format";
import { rangeStart } from "../utils/ranges";
import { COLORS, TOOLTIP } from "../utils/chartTheme";

const KIND_COLOR = {
  income: COLORS.income,
  hub: COLORS.hub,
  expense: COLORS.expense,
  savings: COLORS.accent,
  deficit: COLORS.amber,
};

const isDrillable = (node) => (node.kind === "income" || node.kind === "expense") && !node.grouped;
const typeOf = (node) => (node.kind === "income" ? "income" : "expense");

/**
 * Money-flow diagram: income -> cashflow -> expenses and savings.
 * Click a category (on the chart or in the list below it) to see it over time,
 * then jump to its individual transactions.
 */
const MoneyFlow = ({ range, refreshKey, onViewTransactions }) => {
  const { data, loading, error } = useMoneyFlow(range, refreshKey);
  const [selected, setSelected] = useState(null); // { name, type }

  const sankey = useMemo(() => {
    if (!data?.nodes.length) return null;
    const index = new Map(data.nodes.map((n, i) => [n.id, i]));
    return {
      nodes: data.nodes.map((n) => ({ ...n })),
      links: data.links.map((l) => ({ source: index.get(l.source), target: index.get(l.target), value: l.value })),
    };
  }, [data]);

  const select = useCallback((node) => {
    if (isDrillable(node)) setSelected({ name: node.name, type: typeOf(node) });
  }, []);

  const renderNode = useCallback(
    ({ x, y, width, height, payload }) => {
      const color = KIND_COLOR[payload.kind];
      const drillable = isDrillable(payload);
      const isSelected = selected && drillable && selected.name === payload.name && selected.type === typeOf(payload);
      const left = payload.kind === "income";
      const hub = payload.kind === "hub";

      return (
        <g
          onClick={() => select(payload)}
          style={{ cursor: drillable ? "pointer" : "default" }}
          data-testid={`flow-node-${payload.id}`}
        >
          <rect x={x} y={y} width={width} height={height} fill={color} stroke={isSelected ? "#ffffff" : "none"} strokeWidth={2} rx={2} />
          <text
            x={hub ? x + width / 2 : left ? x - 8 : x + width + 8}
            y={hub ? y - 8 : y + height / 2}
            textAnchor={hub ? "middle" : left ? "end" : "start"}
            dominantBaseline={hub ? "auto" : "middle"}
            fontSize={12}
            fill={COLORS.text}
            fontWeight={isSelected ? 700 : 400}
            >
            {payload.name}
            {!hub && (
              <tspan fill={COLORS.muted} dx={6}>
                {formatCurrency(payload.value)}
              </tspan>
            )}
          </text>
        </g>
      );
    },
    [selected, select]
  );

  const renderLink = useCallback(
    ({ sourceX, targetX, sourceY, targetY, sourceControlX, targetControlX, linkWidth, payload }) => (
      <path
        d={`M${sourceX},${sourceY} C${sourceControlX},${sourceY} ${targetControlX},${targetY} ${targetX},${targetY}`}
        fill="none"
        stroke={KIND_COLOR[payload.source.kind === "hub" ? payload.target.kind : payload.source.kind]}
        strokeOpacity={0.28}
        strokeWidth={Math.max(linkWidth, 1)}
      />
    ),
    []
  );

  const categories = data?.nodes.filter(isDrillable) ?? [];
  const tallest = Math.max(
    1,
    data?.nodes.filter((n) => n.kind === "income" || n.kind === "deficit").length ?? 0,
    data?.nodes.filter((n) => n.kind === "expense" || n.kind === "savings").length ?? 0
  );
  const height = Math.min(560, Math.max(320, 70 + tallest * 46));

  const viewTransactions = () =>
    onViewTransactions({ category: selected.name, type: selected.type, from: rangeStart(range) });

  if (error) return <Alert variant="danger">{error}</Alert>;
  if (loading && !data) {
    return (
      <div className="text-center my-5">
        <div className="spinner-border text-primary" role="status" aria-label="Loading" />
      </div>
    );
  }
  if (!sankey) {
    return <p className="text-muted text-center py-5">No transactions in this period yet. Add some to see where your money flows.</p>;
  }

  return (
    <>
      <div className="card p-3">
        <h5 className="mb-1">Where your money goes</h5>
        <p className="text-muted small mb-3">
          Income flows into your cashflow, then out to expenses and savings. Select a category to follow it over time.
        </p>

        <div className="overflow-auto">
          <div style={{ minWidth: 720 }}>
            <ResponsiveContainer width="100%" height={height}>
              <Sankey
                data={sankey}
                node={renderNode}
                link={renderLink}
                nodePadding={22}
                nodeWidth={12}
                margin={{ top: 24, right: 170, bottom: 8, left: 150 }}
              >
                <Tooltip formatter={formatCurrency} {...TOOLTIP} />
              </Sankey>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="mt-3" role="group" aria-label="Categories">
          <span className="text-muted small me-2">Explore a category:</span>
          {categories.map((c) => {
            const active = selected?.name === c.name && selected?.type === typeOf(c);
            return (
              <button
                key={c.id}
                type="button"
                className={`btn btn-sm me-2 mb-2 ${active ? "btn-primary" : "btn-outline-secondary"}`}
                aria-pressed={active}
                onClick={() => select(c)}
              >
                {c.name} · {formatCurrency(c.value)}
              </button>
            );
          })}
        </div>
      </div>

      {selected && (
        <CategoryDetail
          name={selected.name}
          type={selected.type}
          range={range}
          onViewTransactions={viewTransactions}
        />
      )}
    </>
  );
};

export default MoneyFlow;
