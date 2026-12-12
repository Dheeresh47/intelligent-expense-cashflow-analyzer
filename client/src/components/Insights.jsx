import { buildInsights } from "../utils/insights";

/** Facts worked out from the user's own numbers by fixed rules (not AI). */
const Insights = ({ data }) => {
  const items = buildInsights(data);
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="highlights-title" className="mb-3">
      <div className="d-flex align-items-baseline justify-content-between mb-2">
        <h2 id="highlights-title" className="h6 mb-0">
          Highlights
        </h2>
        <span className="text-muted small">Calculated from your transactions with fixed rules, not AI.</span>
      </div>
      <div className="row g-3">
        {items.map((item) => (
          <div className="col-md-6 col-xl-4" key={item.id}>
            <div className={`insight ${item.tone}`}>
              <div>
                <div className="insight-title">{item.title}</div>
                <p className="insight-text">{item.text}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Insights;
