import { hourLookup } from "./core/hours.js";
import { isForecastExpired } from "./core/status.js";
import { clockToMinutes, placeTime, toLocalTime, toMinutes } from "./core/time.js";
import {
  clockOf,
  confidenceOf,
  dateLabel,
  dateOf,
  hourFactorValue,
  NO_DATA_TEXT,
  stationName,
  updatedText,
} from "./format.js";
import { WORDS } from "./words.js";

const HOUR = 60;
const DAY_HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const NO_WINDOW_TEXT = { noWindow: "None", noGoodWindow: "No good window", missing: NO_DATA_TEXT };

const clockLabel = (hour) => `${String(hour).padStart(2, "0")}:00`;

const isAllowed = (hour, ranges) =>
  ranges.some(
    ({ start, end }) =>
      hour * HOUR < clockToMinutes(end) && (hour + 1) * HOUR > clockToMinutes(start),
  );

const hasStarted = ({ start }, nowMinutes) => toMinutes(start) < nowMinutes;

function bestText({ best, reason }, nowMinutes) {
  if (best === null) return NO_WINDOW_TEXT[reason];
  return hasStarted(best, nowMinutes) ? "Started" : clockOf(best.start);
}

const isInBest = ({ best }, minutes, nowMinutes) =>
  best !== null &&
  !hasStarted(best, nowMinutes) &&
  minutes >= toMinutes(best.start) &&
  minutes < toMinutes(best.end);

export function calendarView({ snapshot, settings, nowMs, showAll }) {
  const now = placeTime(nowMs, snapshot.utcOffsetSeconds);
  const updated = updatedText(snapshot.fetchedAt, now);
  if (isForecastExpired(snapshot, settings, nowMs)) return { isExpired: true, updated };

  const nowMinutes = toMinutes(now);
  const hourAt = hourLookup(snapshot.hours);
  // Counted from the refresh, so a day never gains confidence just because the clock moved.
  const days = snapshot.windows
    .map((day, daysAhead) => ({ ...day, confidence: confidenceOf(daysAhead) }))
    .filter(({ date }) => date >= dateOf(now));

  const cell = (day, hour) => {
    const minutes = toMinutes(`${day.date}T00:00`) + hour * HOUR;
    const isPast = minutes + HOUR <= nowMinutes;
    return {
      start: toLocalTime(minutes),
      verdict: isPast ? null : hourAt(minutes).verdict,
      isBest: isInBest(day, minutes, nowMinutes),
    };
  };
  const hours = DAY_HOURS.filter(
    (hour) => showAll || isAllowed(hour, snapshot.basis.allowedRanges),
  );
  return {
    isExpired: false,
    updated,
    station: snapshot.now.station,
    days: days.map((day) => ({
      label: dateLabel(day.date),
      confidence: day.confidence,
      best: bestText(day, nowMinutes),
    })),
    rows: hours.map((hour, index) => ({
      label: clockLabel(hour),
      hasGapBefore: index > 0 && hours[index - 1] !== hour - 1,
      cells: days.map((day) => cell(day, hour)),
    })),
  };
}

export function hourDetails(snapshot, start) {
  const minutes = toMinutes(start);
  const { verdict, reason, factors = [] } = hourLookup(snapshot.hours)(minutes);
  const daysAhead = snapshot.windows.findIndex(({ date }) => date === dateOf(start));
  const { station } = snapshot.now;
  const isMeasured = (factor) =>
    factor === "pm25" &&
    station !== null &&
    start.slice(0, "YYYY-MM-DDTHH".length) === snapshot.fetchedAt.slice(0, "YYYY-MM-DDTHH".length);
  return {
    title: `${dateLabel(start)}, ${clockOf(start)} to ${clockOf(toLocalTime(minutes + HOUR))}`,
    verdict,
    confidence: confidenceOf(daysAhead),
    rows: Object.entries(WORDS.factors).map(([factor, { name }]) => {
      const result = factors.find((each) => each.factor === factor) ?? {
        factor,
        value: null,
        verdict: "NO_DATA",
      };
      return {
        factor,
        name,
        source: isMeasured(factor) ? `Measured, ${stationName(station)}` : null,
        value: hourFactorValue(result),
        verdict: result.verdict,
        isReason: factor === reason,
      };
    }),
  };
}
