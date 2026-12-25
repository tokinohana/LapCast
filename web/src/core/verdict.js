import { isMissing } from "./missing.js";

const STORM_CODES = [95, 96, 97, 99];
const LIMITED_FACTORS = ["pm25", "ozone", "apparentTemp", "rainMm", "gustKmh", "rainProb", "uv"];
const REQUIRED_FACTORS = ["thunderstorm", "pm25", "apparentTemp", "rainMm"];

export const isStorm = (weatherCode) => STORM_CODES.includes(weatherCode);

const truncateToOneDecimal = (value) => Math.trunc(value * 10) / 10;

function limitVerdict(value, { caution, skip }) {
  if (skip !== null && value >= skip) return "SKIP";
  if (value >= caution) return "CAUTION";
  return "GO";
}

// The verdict PM2.5 would give by itself.
export const pm25Band = (value, limits) => limitVerdict(truncateToOneDecimal(value), limits);

function limitedFactor(factor, rawValue, limits) {
  if (isMissing(rawValue)) return { factor, value: null, verdict: "NO_DATA" };
  const value = factor === "pm25" ? truncateToOneDecimal(rawValue) : rawValue;
  return { factor, value, verdict: limitVerdict(value, limits) };
}

function thunderstormVerdict(weatherCode, adjacentStorm) {
  if (isStorm(weatherCode)) return "SKIP";
  if (adjacentStorm) return "CAUTION";
  return isMissing(weatherCode) ? "NO_DATA" : "GO";
}

function thunderstormFactor(weatherCode, adjacentStorm) {
  return {
    factor: "thunderstorm",
    value: isMissing(weatherCode) ? null : weatherCode,
    verdict: thunderstormVerdict(weatherCode, adjacentStorm),
  };
}

function overallVerdict(factors) {
  // Factors are in tie-break order, so the first match is the reason.
  const firstWith = (verdict) => factors.find((result) => result.verdict === verdict);

  const skip = firstWith("SKIP");
  if (skip) return { verdict: "SKIP", reason: skip.factor };
  // By value, because a storm nearby gives a verdict even when the hour's own code is missing.
  if (factors.some(({ factor, value }) => REQUIRED_FACTORS.includes(factor) && value === null)) {
    return { verdict: "NO_DATA", reason: "missing" };
  }
  const caution = firstWith("CAUTION");
  if (caution) return { verdict: "CAUTION", reason: caution.factor };
  return { verdict: "GO", reason: null };
}

export function hourVerdict(conditions, limits, adjacentStorm) {
  const factors = [
    thunderstormFactor(conditions.weatherCode, adjacentStorm),
    ...LIMITED_FACTORS.map((factor) => limitedFactor(factor, conditions[factor], limits[factor])),
  ];
  return { ...overallVerdict(factors), factors };
}

export function withoutPm25(hour) {
  const factors = hour.factors.filter(({ factor }) => factor !== "pm25");
  return { ...hour, ...overallVerdict(factors), factors };
}
