import { WORDS } from "./words.js";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_MS = 24 * 60 * 60_000;

export const NO_DATA_TEXT = WORDS.forecast.NO_DATA;

export const clockOf = (localTime) => localTime.slice(11, 16);
export const dateOf = (localTime) => localTime.slice(0, 10);
const dayNumber = (localTime) => Date.parse(`${dateOf(localTime)}T00:00Z`) / DAY_MS;

export function dateLabel(localTime) {
  const date = new Date(`${dateOf(localTime)}T00:00Z`);
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()}`;
}

export function dayLabel(localTime, now) {
  const daysAhead = dayNumber(localTime) - dayNumber(now);
  if (daysAhead === 0) return "Today";
  if (daysAhead === 1) return "Tomorrow";
  return dateLabel(localTime);
}

// Truncated, not rounded: 31.96 shown as "32" beside GO would contradict the 32 limit.
export const formatNumber = (value) => String(Math.trunc(value * 10) / 10);

const ESTIMATE_DAYS = 2;

export const confidenceOf = (daysAhead) =>
  daysAhead < ESTIMATE_DAYS ? "Estimate" : "Low confidence";

export const withoutPm25Text = (text) => `${text}, without PM2.5`;

export function updatedText(fetchedAt, now) {
  const day = dayLabel(fetchedAt, now);
  return day === "Today"
    ? `Updated ${clockOf(fetchedAt)}`
    : `Updated ${day}, ${clockOf(fetchedAt)}`;
}

const STORM_VALUES = { SKIP: "During the run", CAUTION: "Close to the run", GO: "None" };

const HOUR_STORM_VALUES = { SKIP: "In this hour", CAUTION: "Near this hour", GO: "None" };

export function factorValue({ factor, value, verdict }, stormValues = STORM_VALUES) {
  if (factor === "thunderstorm" && Object.hasOwn(stormValues, verdict)) {
    return stormValues[verdict];
  }
  if (value === null) return NO_DATA_TEXT;
  return `${formatNumber(value)} ${WORDS.factors[factor].unit}`.trim();
}

export const hourFactorValue = (result) => factorValue(result, HOUR_STORM_VALUES);

const SHORT_STATION_NAMES = { "The Pakubuwono Menteng": "Menteng" };

export const stationName = ({ name }) => SHORT_STATION_NAMES[name] ?? name ?? "Unnamed station";

const WAQI_CREDIT = "World Air Quality Index Project";

export function stationCredits(station) {
  const agencies = (station?.credits ?? []).filter((name) => name?.trim());
  return [...new Set([WAQI_CREDIT, ...agencies])].join(", ");
}

// Rounded up, so a station just past the limit is never shown at the limit.
export function stationIssueText(issue) {
  if (!issue) return null;
  if (issue.kind === "tokenRejected")
    return "WAQI did not accept your token. Check it in Settings.";
  if (issue.kind === "noAnswer") return "No air station answered. Try again later.";
  const name = stationName(issue);
  return issue.kind === "tooFar"
    ? `The closest station found is ${name}, ${Math.ceil(issue.distanceKm)} km away. Only stations within 10 km are used.`
    : `${name} has no recent PM2.5 reading.`;
}

export function stationLine(station) {
  if (station === null) return "Estimate, no nearby station";
  const km = Math.round(station.distanceKm);
  return `${stationName(station)}, ${km < 1 ? "under 1" : km} km`;
}
