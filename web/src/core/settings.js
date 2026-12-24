import { LIMITS_BY_PROFILE } from "./limits.js";
import { isMissing } from "./missing.js";

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_RUN_MINUTES = 12 * 60;

export const DEFAULT_SETTINGS = Object.freeze({
  profile: "standard",
  pm25Limits: null,
  runMinutes: 60,
  allowedRanges: [
    { start: "05:00", end: "08:00" },
    { start: "16:00", end: "19:00" },
  ],
  token: "",
  stationIds: ["A521365"],
  manualPlace: null,
});

const isWithin = (value, low, high) => !isMissing(value) && value >= low && value <= high;
const isText = (value) => typeof value === "string" && value.trim() !== "";
const isListOf = (check) => (value) => Array.isArray(value) && value.every(check);

const isLimits = (value) =>
  !isMissing(value?.caution) &&
  !isMissing(value?.skip) &&
  value.caution > 0 &&
  value.caution <= value.skip;

const isRange = (value) =>
  CLOCK.test(value?.start) &&
  (CLOCK.test(value?.end) || value?.end === "24:00") &&
  value.start < value.end;

const isPlace = (value) =>
  isText(value?.name) && isWithin(value.latitude, -90, 90) && isWithin(value.longitude, -180, 180);

const IS_VALID = {
  profile: (value) => typeof value === "string" && Object.hasOwn(LIMITS_BY_PROFILE, value),
  pm25Limits: isLimits,
  runMinutes: (value) => isWithin(value, 1, MAX_RUN_MINUTES),
  allowedRanges: (value) => isListOf(isRange)(value) && value.length > 0,
  token: isText,
  stationIds: isListOf(isText),
  manualPlace: isPlace,
};

// An unusable saved value falls back to its default. A broken limit would otherwise
// compare as "never reached" and look like GO.
export function normaliseSettings(saved) {
  const entries = Object.entries(DEFAULT_SETTINGS).map(([name, fallback]) => {
    const value = saved?.[name];
    return [name, IS_VALID[name](value) ? value : fallback];
  });
  return Object.fromEntries(entries);
}
