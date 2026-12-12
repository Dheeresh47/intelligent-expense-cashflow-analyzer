/** Mongo date filter for a range of "all" or a number of months back from now. */
export const dateFilterFor = (range) => {
  if (!range || range === "all") return {};
  const start = new Date();
  start.setMonth(start.getMonth() - parseInt(range, 10));
  return { date: { $gte: start } };
};
