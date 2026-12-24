import { WORDS } from "./words.js";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_MS = 24 * 60 * 60_000;

export const NO_DATA_TEXT = WORDS.forecast.NO_DATA;

export const clockOf = (localTime) => localTime.slice(11, 16);
const dateOf = (localTime) => localTime.slice(0, 10);
const dayNumber = (localTime) => Date.parse(`${dateOf(localTime)}T00:00Z`) / DAY_MS;

export function dayLabel(localTime, now) {
  const daysAhead = dayNumber(localTime) - dayNumber(now);
  if (daysAhead === 0) return "Today";
  if (daysAhead === 1) return "Tomorrow";
  const date = new Date(`${dateOf(localTime)}T00:00Z`);
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()}`;
}

// Truncated, not rounded: 31.96 shown as "32" beside GO would contradict the 32 limit.
export const formatNumber = (value) => String(Math.trunc(value * 10) / 10);

const STORM_VALUES = { SKIP: "During the run", CAUTION: "Close to the run", GO: "None" };

export function factorValue({ factor, value, verdict }) {
  if (factor === "thunderstorm" && Object.hasOwn(STORM_VALUES, verdict)) {
    return STORM_VALUES[verdict];
  }
  if (value === null) return NO_DATA_TEXT;
  return `${formatNumber(value)} ${WORDS.factors[factor].unit}`.trim();
}

const SHORT_STATION_NAMES = { "The Pakubuwono Menteng": "Menteng" };

export const stationName = ({ name }) => SHORT_STATION_NAMES[name] ?? name ?? "Unnamed station";

export function stationLine(station) {
  if (station === null) return "Estimate, no nearby station";
  const km = Math.round(station.distanceKm);
  return `${stationName(station)}, ${km < 1 ? "under 1" : km} km`;
}
