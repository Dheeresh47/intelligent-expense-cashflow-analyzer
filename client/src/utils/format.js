const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrExact = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Whole-rupee amount for summaries and charts, e.g. ₹1,00,000. */
export const formatCurrency = (value) => inr.format(value);

/** Exact amount with paise for individual transactions, e.g. ₹250.50. */
export const formatExact = (value) => inrExact.format(value);

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

/** Today as YYYY-MM-DD in local time (for <input type="date" max>). */
export const today = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
