import { limitsWith } from "./limits.js";
import { MAX_FORECAST_AGE } from "./now.js";
import { placeTime, toMinutes } from "./time.js";

const FRESH_MINUTES = 10;
const MAX_CLOCK_ERROR_MINUTES = 10;

// The settings a verdict depends on. Kept in the snapshot, so a verdict judged with
// other settings can be recognised.
export const settingsBasis = (settings) => ({
  limits: limitsWith(settings),
  runMinutes: settings.runMinutes,
  allowedRanges: settings.allowedRanges,
});

const isSameBasis = (snapshot, settings) =>
  JSON.stringify(snapshot.basis) === JSON.stringify(settingsBasis(settings));

const nowAtPlace = (snapshot, nowMs) => toMinutes(placeTime(nowMs, snapshot.utcOffsetSeconds));

const minutesSinceRefresh = (snapshot, nowMs) =>
  nowAtPlace(snapshot, nowMs) - toMinutes(snapshot.fetchedAt);

const isUntrustworthy = (snapshot, settings, nowMs) =>
  !isSameBasis(snapshot, settings) ||
  minutesSinceRefresh(snapshot, nowMs) < -MAX_CLOCK_ERROR_MINUTES;

// For the calendar and the next good window, which outlive the NOW verdict.
export const isForecastExpired = (snapshot, settings, nowMs) =>
  isUntrustworthy(snapshot, settings, nowMs) ||
  minutesSinceRefresh(snapshot, nowMs) > MAX_FORECAST_AGE;

export function isExpired(snapshot, settings, nowMs) {
  if (isUntrustworthy(snapshot, settings, nowMs)) return true;
  const { validUntil } = snapshot.now;
  return validUntil !== null && nowAtPlace(snapshot, nowMs) > toMinutes(validUntil);
}

export function isFresh(snapshot, settings, nowMs) {
  return (
    minutesSinceRefresh(snapshot, nowMs) < FRESH_MINUTES && !isExpired(snapshot, settings, nowMs)
  );
}
