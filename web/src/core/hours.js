import { toMinutes } from "./time.js";

export const HOUR = 60;

const SEVERITY = ["GO", "CAUTION", "NO_DATA", "SKIP"];
const MISSING_HOUR = { verdict: "NO_DATA", reason: "missing" };

const severityOf = ({ verdict }) => SEVERITY.indexOf(verdict);

export const isWorse = (candidate, current) => severityOf(candidate) > severityOf(current);

export const worstOf = (hours) =>
  hours.reduce((worst, hour) => (isWorse(hour, worst) ? hour : worst));

export const hourStartsBetween = (first, end) =>
  Array.from({ length: Math.ceil((end - first) / HOUR) }, (_, index) => first + index * HOUR);

export function hourLookup(hours) {
  const byStart = new Map(hours.map((hour) => [toMinutes(hour.start), hour]));
  return (start) => byStart.get(start) ?? MISSING_HOUR;
}
