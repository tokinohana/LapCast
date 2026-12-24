import { limitsWith } from "./limits.js";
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

export function isExpired(snapshot, settings, nowMs) {
  const now = nowAtPlace(snapshot, nowMs);
  if (!isSameBasis(snapshot, settings)) return true;
  if (now < toMinutes(snapshot.fetchedAt) - MAX_CLOCK_ERROR_MINUTES) return true;
  const { validUntil } = snapshot.now;
  return validUntil !== null && now > toMinutes(validUntil);
}

export function isFresh(snapshot, settings, nowMs) {
  const age = nowAtPlace(snapshot, nowMs) - toMinutes(snapshot.fetchedAt);
  return age < FRESH_MINUTES && !isExpired(snapshot, settings, nowMs);
}
