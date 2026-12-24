import { limitsFor } from "./core/limits.js";
import { clockToMinutes } from "./core/time.js";

const MIN_RUN_MINUTES = 5;
const MAX_RUN_MINUTES = 720;

const isBlank = (text) => text.trim() === "";
// Indonesian keyboards and habits use a decimal comma.
const toNumber = (text) => (isBlank(text) ? Number.NaN : Number(text.trim().replace(",", ".")));
const roundPlace = (degrees) => Math.round(degrees * 100) / 100;

export function formFromSettings(settings) {
  const { pm25Limits, manualPlace } = settings;
  const [first, second] = settings.allowedRanges;
  return {
    ranges: [first, second ?? { start: "", end: "" }],
    runMinutes: String(settings.runMinutes),
    profile: settings.profile,
    caution: pm25Limits ? String(pm25Limits.caution) : "",
    skip: pm25Limits ? String(pm25Limits.skip) : "",
    token: settings.token,
    stationIds: settings.stationIds,
    placeName: manualPlace?.name ?? "",
    latitude: manualPlace ? String(manualPlace.latitude) : "",
    longitude: manualPlace ? String(manualPlace.longitude) : "",
  };
}

function readRanges(ranges) {
  const used = ranges.filter(({ start, end }) => start !== "" || end !== "");
  if (used.length === 0) return { error: "Choose at least one time range." };
  if (used.some(({ start, end }) => start === "" || end === "")) {
    return { error: "Choose both a start and an end." };
  }
  if (used.some(({ start, end }) => clockToMinutes(start) >= clockToMinutes(end))) {
    return { error: "The end must be later than the start." };
  }
  return { value: used };
}

function readRunMinutes(text) {
  const value = toNumber(text);
  return Number.isInteger(value) && value >= MIN_RUN_MINUTES && value <= MAX_RUN_MINUTES
    ? { value }
    : { error: `Enter whole minutes, from ${MIN_RUN_MINUTES} to ${MAX_RUN_MINUTES}.` };
}

function readLimits({ profile, caution, skip }) {
  if (isBlank(caution) && isBlank(skip)) return { value: null };
  const defaults = limitsFor(profile).pm25;
  const value = {
    caution: isBlank(caution) ? defaults.caution : toNumber(caution),
    skip: isBlank(skip) ? defaults.skip : toNumber(skip),
  };
  if (!(value.caution > 0 && value.skip > 0)) {
    return { error: "Enter numbers above 0, or leave empty for the default." };
  }
  if (value.caution > value.skip) return { error: "Caution must not be higher than skip." };
  return { value };
}

function readPlace({ placeName, latitude, longitude }) {
  if ([placeName, latitude, longitude].every(isBlank)) return { value: null };
  const [lat, lng] = [toNumber(latitude), toNumber(longitude)];
  if (isBlank(placeName)) return { error: "Enter a name for the place." };
  if (!(Math.abs(lat) <= 90)) return { error: "Latitude must be from -90 to 90, such as -6.18." };
  if (!(Math.abs(lng) <= 180)) {
    return { error: "Longitude must be from -180 to 180, such as 106.83." };
  }
  return {
    value: { name: placeName.trim(), latitude: roundPlace(lat), longitude: roundPlace(lng) },
  };
}

export function readForm(form) {
  const fields = {
    allowedRanges: readRanges(form.ranges),
    runMinutes: readRunMinutes(form.runMinutes),
    pm25Limits: readLimits(form),
    manualPlace: readPlace(form),
  };
  const entries = Object.entries(fields);
  const errors = Object.fromEntries(
    entries.filter(([, { error }]) => error).map(([name, { error }]) => [name, error]),
  );
  if (Object.keys(errors).length > 0) return { settings: null, errors };
  return {
    settings: {
      profile: form.profile,
      token: form.token.trim(),
      stationIds: form.stationIds.map((id) => id.trim()).filter((id) => id !== ""),
      ...Object.fromEntries(entries.map(([name, { value }]) => [name, value])),
    },
    errors,
  };
}

export function limitWarning(form) {
  const { value } = readLimits(form);
  if (!value) return null;
  const defaults = limitsFor(form.profile).pm25;
  const looser = ["caution", "skip"].filter((level) => value[level] > defaults[level]);
  if (looser.length === 0) return null;
  return `Looser than the default of ${looser.map((level) => defaults[level]).join(" and ")}.`;
}

export function rangeWarning(form) {
  const { value: ranges } = readRanges(form.ranges);
  const { value: runMinutes } = readRunMinutes(form.runMinutes);
  if (!ranges || !runMinutes) return null;
  const longest = Math.max(
    ...ranges.map(({ start, end }) => clockToMinutes(end) - clockToMinutes(start)),
  );
  return Math.ceil(runMinutes / 60) * 60 > longest
    ? "No time range is long enough for this run, so no window can be suggested."
    : null;
}
