import { calendarHours } from "./calendar-hours.js";
import { HOUR } from "./hours.js";
import { isMissing } from "./missing.js";
import { distanceKm } from "./station.js";
import { toMinutes } from "./time.js";
import { pm25Band } from "./verdict.js";

const DAY = 24 * HOUR;
const FORECAST_AGE = { min: 18 * HOUR, max: 30 * HOUR };
const BASELINE_AGE = { min: 23 * HOUR, max: 25 * HOUR };
const MAX_PLACE_DISTANCE_KM = 10;
// A reading can arrive this long after it was measured, and still needs its forecast and baseline.
const MAX_READING_DELAY = 2 * HOUR;
const MAX_COMPARISONS = 1000;
const NEEDED_COMPARISONS = 30;

export const EMPTY_LOG = Object.freeze({ forecasts: [], readings: [], comparisons: [] });

const hourOf = (time) => Math.floor(toMinutes(time) / HOUR) * HOUR;

const minutesBetween = (earlier, later) => toMinutes(later) - toMinutes(earlier);

const isWithin = (age, { min, max }) => age >= min && age <= max;

const isSameHour = (a, b) =>
  a.station === b.station && hourOf(a.measuredAt) === hourOf(b.measuredAt);

// Only the hours a later reading could be compared with.
function forecastToLog(snapshot) {
  const { fetchedAt, place, hours } = snapshot;
  const shown = calendarHours(snapshot);
  const made = toMinutes(fetchedAt);
  const isComparable = ({ start }) =>
    toMinutes(start) + HOUR > made + FORECAST_AGE.min &&
    toMinutes(start) <= made + FORECAST_AGE.max;
  const { latitude, longitude } = place;
  return {
    fetchedAt,
    latitude,
    longitude,
    hours: hours
      .map(({ start, factors }, index) => ({
        start,
        verdict: shown[index].verdict,
        pm25: factors.find(({ factor }) => factor === "pm25").value,
      }))
      .filter((hour) => isComparable(hour) && !isMissing(hour.pm25)),
  };
}

const readingToLog = ({ name, measuredAt, pm25 }) => ({ station: name, measuredAt, pm25 });

// Sorting is stable and entries are in the order they were saved, so a tie goes to the older one.
function closestToADay(entries, timeOf, measuredAt, allowedAge) {
  const ageOf = (entry) => minutesBetween(timeOf(entry), measuredAt);
  const distanceFromADay = (entry) => Math.abs(ageOf(entry) - DAY);
  const [closest] = entries
    .filter((entry) => isWithin(ageOf(entry), allowedAge))
    .toSorted((a, b) => distanceFromADay(a) - distanceFromADay(b));
  return closest ?? null;
}

function forecastFor({ measuredAt }, place, forecasts) {
  const candidates = forecasts
    .filter((forecast) => distanceKm(place, forecast) <= MAX_PLACE_DISTANCE_KM)
    .flatMap(({ fetchedAt, hours }) => hours.map((hour) => ({ ...hour, fetchedAt })))
    .filter(({ start }) => toMinutes(start) === hourOf(measuredAt));
  return closestToADay(candidates, ({ fetchedAt }) => fetchedAt, measuredAt, FORECAST_AGE);
}

function baselineFor({ station, measuredAt }, readings) {
  // Two stations without a name could be different ones.
  if (station === null) return null;
  const sameStation = readings.filter((reading) => reading.station === station);
  return closestToADay(sameStation, (reading) => reading.measuredAt, measuredAt, BASELINE_AGE);
}

function compare(reading, place, { forecasts, readings, comparisons }) {
  if (comparisons.some((comparison) => isSameHour(comparison, reading))) return null;
  const forecast = forecastFor(reading, place, forecasts);
  const baseline = baselineFor(reading, readings);
  if (forecast === null || baseline === null) return null;
  return {
    station: reading.station,
    measuredAt: reading.measuredAt,
    actual: reading.pm25,
    forecast: forecast.pm25,
    forecastVerdict: forecast.verdict,
    baseline: baseline.pm25,
  };
}

export function logRefresh(log, snapshot) {
  const { fetchedAt, place, now } = snapshot;
  const reading = now.station === null ? null : readingToLog(now.station);
  const comparison = reading && compare(reading, place, log);
  const isUsable = (time, { max }) => minutesBetween(time, fetchedAt) <= max + MAX_READING_DELAY;

  return {
    forecasts: [...log.forecasts, forecastToLog(snapshot)].filter(
      (forecast) => forecast.hours.length > 0 && isUsable(forecast.fetchedAt, FORECAST_AGE),
    ),
    readings: [...log.readings, reading].filter(
      (entry) => entry !== null && isUsable(entry.measuredAt, BASELINE_AGE),
    ),
    comparisons: [...log.comparisons, comparison]
      .filter((entry) => entry !== null)
      .slice(-MAX_COMPARISONS),
  };
}

export function accuracySummary(comparisons, pm25Limits) {
  const bandOf = (value) => pm25Band(value, pm25Limits);
  const countWhere = (matches) => comparisons.filter(matches).length;
  const isLikelyGood = ({ forecastVerdict }) => forecastVerdict === "GO";

  const count = comparisons.length;
  const forecastRight = countWhere(({ actual, forecast }) => bandOf(actual) === bandOf(forecast));
  const baselineRight = countWhere(({ actual, baseline }) => bandOf(actual) === bandOf(baseline));
  return {
    count,
    needed: NEEDED_COMPARISONS,
    forecastRight,
    baselineRight,
    likelyGood: countWhere(isLikelyGood),
    likelyGoodSkipped: countWhere(
      (comparison) => isLikelyGood(comparison) && bandOf(comparison.actual) === "SKIP",
    ),
    leavesOutPm25: count >= NEEDED_COMPARISONS && forecastRight <= baselineRight,
  };
}
