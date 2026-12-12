export const RANGES = [
  { value: "all", label: "All time" },
  { value: "1", label: "Last month" },
  { value: "3", label: "Last 3 months" },
  { value: "6", label: "Last 6 months" },
  { value: "12", label: "Last 12 months" },
];

/** YYYY-MM-DD for the start of a range ("all" has no start), in local time. */
export const rangeStart = (range) => {
  if (!range || range === "all") return "";
  const d = new Date();
  d.setMonth(d.getMonth() - Number(range));
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
