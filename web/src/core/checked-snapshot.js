import { accuracySummary, logRefresh } from "./accuracy.js";
import { buildSnapshot } from "./snapshot.js";

// The reading of this refresh can be the one that decides whether PM2.5 stays in the calendar.
// So the log is updated once to find out, and again with the verdicts that are then shown.
export function checkedSnapshot({ log, ...input }) {
  const draft = buildSnapshot({ ...input, leavesOutPm25: false });
  if (draft === null) return { snapshot: null, log };
  const { comparisons } = logRefresh(log, draft);
  const { leavesOutPm25 } = accuracySummary(comparisons, draft.basis.limits.pm25);
  const snapshot = leavesOutPm25 ? buildSnapshot({ ...input, leavesOutPm25 }) : draft;
  return { snapshot, log: logRefresh(log, snapshot) };
}
