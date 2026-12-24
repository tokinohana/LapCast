import { HOUR, hourLookup, hourStartsBetween, isWorse, worstOf } from "./hours.js";
import { toLocalTime, toMinutes } from "./time.js";

const DAY = 24 * HOUR;
const COMFORTABLE_TEMP = 24;
const TEMP_SPAN = 15;
const RAIN_SPAN = 7.6;
// Adding the same hours in a different order can differ in the last digits. Without this,
// that noise would decide a tie instead of the earliest start.
const PENALTY_NOISE = 1e-9;

const dateOf = (minutes) => toLocalTime(minutes).slice(0, "YYYY-MM-DD".length);

function clockToMinutes(clock) {
  const [hours, minutes] = clock.split(":").map(Number);
  return hours * HOUR + minutes;
}

const hourPenalty = ({ pm25, apparentTemp, rainMm }, pm25SkipLimit) =>
  pm25 / pm25SkipLimit +
  Math.max(0, apparentTemp - COMFORTABLE_TEMP) / TEMP_SPAN +
  rainMm / RAIN_SPAN;

const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

function candidateStarts(dayStart, { start, end }, length) {
  const firstStart = dayStart + Math.ceil(clockToMinutes(start) / HOUR) * HOUR;
  const lastStart = dayStart + clockToMinutes(end) - length;
  return hourStartsBetween(firstStart, lastStart + 1);
}

function windowAt(start, length, hourAt) {
  const hours = hourStartsBetween(start, start + length).map(hourAt);
  return { start, end: start + length, verdict: worstOf(hours).verdict, hours };
}

const isUsable = ({ verdict }) => verdict === "GO" || verdict === "CAUTION";

function isBetter(candidate, best) {
  if (isWorse(best, candidate)) return true;
  if (isWorse(candidate, best)) return false;
  return candidate.penalty < best.penalty - PENALTY_NOISE;
}

function reasonForNone(candidates) {
  if (candidates.length === 0) return "noWindow";
  return candidates.every(({ verdict }) => verdict === "SKIP") ? "noGoodWindow" : "missing";
}

export function bestWindows({ now, runMinutes, allowedRanges, pm25SkipLimit, days, hours }) {
  const nowMinutes = toMinutes(now);
  const today = Math.floor(nowMinutes / DAY) * DAY;
  const length = Math.ceil(runMinutes / HOUR) * HOUR;
  const hourAt = hourLookup(hours);

  const bestOfDay = (dayStart) => {
    const candidates = allowedRanges
      .flatMap((range) => candidateStarts(dayStart, range, length))
      .filter((start) => start >= nowMinutes)
      .sort((a, b) => a - b)
      .map((start) => windowAt(start, length, hourAt));
    const usable = candidates.filter(isUsable).map(({ hours: windowHours, ...window }) => ({
      ...window,
      penalty: mean(windowHours.map((hour) => hourPenalty(hour, pm25SkipLimit))),
    }));

    const date = dateOf(dayStart);
    if (usable.length === 0) return { date, best: null, reason: reasonForNone(candidates) };
    const best = usable.reduce((leader, window) => (isBetter(window, leader) ? window : leader));
    return {
      date,
      best: { ...best, start: toLocalTime(best.start), end: toLocalTime(best.end) },
      reason: null,
    };
  };

  return Array.from({ length: days }, (_, index) => bestOfDay(today + index * DAY));
}

export function nextWindow(windows, now) {
  const upcoming = windows
    .map(({ best }) => best)
    .filter((best) => best !== null && toMinutes(best.start) >= toMinutes(now));
  const window =
    upcoming.find(({ verdict }) => verdict === "GO") ??
    upcoming.find(({ verdict }) => verdict === "CAUTION");
  if (window) return { window, reason: null };
  const mayBeHidden = windows.some(({ reason }) => reason === "missing");
  return { window: null, reason: mayBeHidden ? "missing" : "noGoodWindow" };
}
