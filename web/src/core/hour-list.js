import { HOUR } from "./hours.js";
import { toLocalTime, toMinutes } from "./time.js";
import { isStorm } from "./verdict.js";

const NO_WEATHER = {
  apparentTemp: null,
  rainMm: null,
  rainProb: null,
  weatherCode: null,
  gustKmh: null,
  uv: null,
};
const NO_AIR = { pm25: null, ozone: null };

function lookup(forecast, whenMissing) {
  const byTime = new Map((forecast?.hours ?? []).map((hour) => [toMinutes(hour.time), hour]));
  return (minutes) => byTime.get(minutes) ?? whenMissing;
}

export function hourList(weather, air) {
  const weatherAt = lookup(weather, NO_WEATHER);
  const airAt = lookup(air, NO_AIR);
  const starts = [...(weather?.hours ?? []), ...(air?.hours ?? [])].map(({ time }) =>
    toMinutes(time),
  );

  return [...new Set(starts)]
    .sort((a, b) => a - b)
    .map((start) => {
      // The API labels these by the end of the hour they describe (RULES.md section 8).
      const during = weatherAt(start + HOUR);
      const hourBefore = weatherAt(start);
      const hourAfter = weatherAt(start + 2 * HOUR);
      return {
        start: toLocalTime(start),
        pm25: airAt(start).pm25,
        ozone: airAt(start).ozone,
        apparentTemp: weatherAt(start).apparentTemp,
        rainMm: during.rainMm,
        rainProb: during.rainProb,
        weatherCode: during.weatherCode,
        gustKmh: during.gustKmh,
        uv: during.uv,
        adjacentStorm: isStorm(hourBefore.weatherCode) || isStorm(hourAfter.weatherCode),
      };
    });
}
