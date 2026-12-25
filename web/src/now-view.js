import { runFactors } from "./core/run-factors.js";
import { isExpired, isForecastExpired } from "./core/status.js";
import { placeTime, toLocalTime, toMinutes } from "./core/time.js";
import { nextWindow } from "./core/windows.js";
import {
  clockOf,
  confidenceOf,
  dayLabel,
  factorValue,
  formatNumber,
  NO_DATA_TEXT,
  stationIssueText,
  stationLine,
  stationName,
  updatedText,
  withoutPm25Text,
} from "./format.js";
import { CURRENT_LOCATION } from "./location.js";
import { WORDS } from "./words.js";

const MAIN_FACTORS = ["pm25", "apparentTemp", "rainMm"];
const WEATHER_FACTORS = ["thunderstorm", "apparentTemp", "rainMm"];

function missingReason(factors) {
  const isMissing = (name) => factors.find(({ factor }) => factor === name)?.verdict === "NO_DATA";
  const weather = factors.length === 0 || WEATHER_FACTORS.some(isMissing);
  const air = factors.length === 0 || isMissing("pm25");
  if (weather && air) return "Forecast missing";
  return weather ? "Weather forecast missing" : "PM2.5 forecast missing";
}

function limitReason({ factor, value, verdict }, limits) {
  const { name } = WORDS.factors[factor];
  if (factor === "thunderstorm") {
    return verdict === "SKIP" ? `${name} during this run` : `${name} close to this run`;
  }
  const level = verdict === "SKIP" ? "skip" : "caution";
  const shown = `${name} ${factorValue({ factor, value, verdict })}`;
  return limits ? `${shown}, ${level} from ${formatNumber(limits[factor][level])}` : shown;
}

// Without limits the text is short enough for a widget.
function reasonText(now, factors, limits) {
  if (now.reason === null) return "No factor over its limit";
  if (now.reason === "noStation") return "No nearby station";
  if (now.reason === "oldForecast") return "Forecast is over 12 hours old";
  if (now.reason === "missing") return missingReason(factors);
  return limitReason(
    factors.find(({ factor }) => factor === now.reason),
    limits,
  );
}

function factorRows({ now }, factors, showVerdicts) {
  const reason = showVerdicts ? now.reason : null;
  const isListed = ({ factor }) => MAIN_FACTORS.includes(factor) || factor === reason;
  const row = (result) => {
    const isMeasured = result.factor === "pm25" && result.isCurrentHour && now.station !== null;
    return {
      factor: result.factor,
      name: WORDS.factors[result.factor].name,
      source: isMeasured ? `Measured, ${stationName(now.station)}` : "Estimate",
      value: factorValue(result),
      verdict: showVerdicts ? result.verdict : null,
      isReason: result.factor === reason,
    };
  };
  const rows = factors.filter(isListed).map(row);
  return [...rows.filter(({ isReason }) => isReason), ...rows.filter(({ isReason }) => !isReason)];
}

function nextView({ windows, leavesOutPm25 }, now, isOld) {
  const labelled = leavesOutPm25 ? withoutPm25Text : (text) => text;
  const { window, reason } = isOld ? { window: null, reason: "missing" } : nextWindow(windows, now);
  if (window === null) {
    const text = reason === "missing" ? NO_DATA_TEXT : "No good window";
    return { text, shortText: text.toLowerCase(), verdict: null, confidence: null };
  }
  const day = dayLabel(window.start, now);
  const daysAhead = windows.findIndex(({ best }) => best === window);
  return {
    text: `${day} ${clockOf(window.start)} to ${clockOf(window.end)}`,
    shortText: labelled(
      `${day === "Today" || day === "Tomorrow" ? day.toLowerCase() : day} ${clockOf(window.start)}`,
    ),
    verdict: window.verdict,
    confidence: labelled(confidenceOf(daysAhead)),
  };
}

export function nowView({ snapshot, settings, nowMs }) {
  const now = placeTime(nowMs, snapshot.utcOffsetSeconds);
  const expired = isExpired(snapshot, settings, nowMs);
  const factors = runFactors(snapshot);
  const { verdict, validUntil, station } = snapshot.now;
  const runEnd = toLocalTime(toMinutes(snapshot.fetchedAt) + snapshot.basis.runMinutes);
  const hasStartBy = verdict === "GO" || verdict === "CAUTION";
  return {
    isExpired: expired,
    verdict: expired ? null : verdict,
    startBy: hasStartBy && !expired ? `Start by ${clockOf(validUntil)}` : null,
    reason: expired ? null : reasonText(snapshot.now, factors, snapshot.basis.limits),
    shortReason: expired ? null : reasonText(snapshot.now, factors, null),
    station: stationLine(station),
    stationIssue: expired ? null : stationIssueText(snapshot.now.stationIssue),
    place: snapshot.place.name === CURRENT_LOCATION ? null : `For ${snapshot.place.name}`,
    updated: updatedText(snapshot.fetchedAt, now),
    runTitle: `This run, ${clockOf(snapshot.fetchedAt)} to ${clockOf(runEnd)}`,
    rows: factorRows(snapshot, factors, !expired),
    next: nextView(snapshot, now, isForecastExpired(snapshot, settings, nowMs)),
  };
}
