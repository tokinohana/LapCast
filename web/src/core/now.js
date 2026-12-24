import { toLocalTime, toMinutes } from "./time.js";

const HOUR = 60;
const MAX_FORECAST_AGE = 12 * HOUR;
const MAX_VALIDITY = 2 * HOUR;
const SEVERITY = ["GO", "CAUTION", "NO_DATA", "SKIP"];

const severityOf = ({ verdict }) => SEVERITY.indexOf(verdict);
const isWorse = (candidate, current) => severityOf(candidate) > severityOf(current);

const hourStartsBetween = (first, end) =>
  Array.from({ length: Math.ceil((end - first) / HOUR) }, (_, index) => first + index * HOUR);

function hourLookup(hours) {
  const byStart = new Map(hours.map((hour) => [toMinutes(hour.start), hour]));
  return (start) => byStart.get(start) ?? { verdict: "NO_DATA", reason: "missing" };
}

function capWithoutStation({ verdict, reason }, stationValid) {
  if (verdict === "GO" && !stationValid) return { verdict: "CAUTION", reason: "noStation" };
  return { verdict, reason };
}

function latestStart({ shown, hourAt, nowMinutes, runEnd, runMinutes }) {
  const limit = nowMinutes + MAX_VALIDITY;
  const firstLaterHour = Math.ceil(runEnd / HOUR) * HOUR;
  const firstWorse = hourStartsBetween(firstLaterHour, limit + runMinutes).find((start) =>
    isWorse(hourAt(start), shown),
  );
  return firstWorse === undefined ? limit : firstWorse - runMinutes;
}

export function nowVerdict({ now, runMinutes, stationValid, forecastFetchedAt, hours }) {
  const nowMinutes = toMinutes(now);
  const forecastAge = nowMinutes - toMinutes(forecastFetchedAt);
  // Written as "not within" so that an unknown age counts as too old.
  if (!(forecastAge <= MAX_FORECAST_AGE)) {
    return { verdict: "NO_DATA", reason: "oldForecast", validUntil: null };
  }

  const hourAt = hourLookup(hours);
  const runEnd = nowMinutes + runMinutes;
  const currentHour = Math.floor(nowMinutes / HOUR) * HOUR;
  const worstHour = hourStartsBetween(currentHour, runEnd)
    .map(hourAt)
    .reduce((worst, hour) => (isWorse(hour, worst) ? hour : worst));

  const shown = capWithoutStation(worstHour, stationValid);
  if (shown.verdict === "NO_DATA") return { ...shown, validUntil: null };
  const validUntil = latestStart({ shown, hourAt, nowMinutes, runEnd, runMinutes });
  return { ...shown, validUntil: toLocalTime(validUntil) };
}
