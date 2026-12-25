import { isMissing } from "./missing.js";
import { placeTime, toMinutes } from "./time.js";

const MAX_DISTANCE_KM = 10;
const MAX_AGE_MINUTES = 120;
const MAX_CLOCK_ERROR_MINUTES = 10;
const EARTH_RADIUS_KM = 6371;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

export function distanceKm(from, to) {
  if ([from, to].some((point) => isMissing(point.latitude) || isMissing(point.longitude))) {
    return null;
  }
  const halfLat = toRadians(to.latitude - from.latitude) / 2;
  const halfLng = toRadians(to.longitude - from.longitude) / 2;
  const chord =
    Math.sin(halfLat) ** 2 +
    Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(halfLng) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(chord));
}

export function stationReading(station, place, utcOffsetSeconds) {
  const { name, measuredAtMs, pm25, credits } = station;
  return {
    name,
    distanceKm: distanceKm(place, station),
    measuredAt: isMissing(measuredAtMs) ? null : placeTime(measuredAtMs, utcOffsetSeconds),
    pm25,
    credits,
  };
}

export function isValidReading(reading, now) {
  if (isMissing(reading.pm25) || isMissing(reading.distanceKm)) return false;
  const age = toMinutes(now) - toMinutes(reading.measuredAt);
  return (
    reading.distanceKm <= MAX_DISTANCE_KM &&
    age <= MAX_AGE_MINUTES &&
    age >= -MAX_CLOCK_ERROR_MINUTES
  );
}

export const chooseStation = (readings, now) =>
  readings.find((reading) => isValidReading(reading, now)) ?? null;

// Explains why no station was used. A station in range says more than one that is too far.
export function stationIssue(responses, readings, now) {
  if (responses.length === 0 || chooseStation(readings, now) !== null) return null;
  if (responses.some((response) => response?.data === "Invalid key")) {
    return { kind: "tokenRejected" };
  }
  const located = readings.filter((reading) => !isMissing(reading.distanceKm));
  const [nearest] = located.toSorted((a, b) => a.distanceKm - b.distanceKm);
  if (nearest === undefined) return { kind: "noAnswer" };
  const { name, distanceKm, measuredAt } = nearest;
  const kind = distanceKm > MAX_DISTANCE_KM ? "tooFar" : "noRecentReading";
  return { kind, name, distanceKm, measuredAt };
}
