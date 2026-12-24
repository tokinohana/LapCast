import { aqiToPm25 } from "./air.js";
import { isMissing } from "./missing.js";
import { zonedToEpochMs } from "./time.js";

const WEATHER_FIELDS = {
  apparentTemp: "apparent_temperature",
  rainMm: "precipitation",
  rainProb: "precipitation_probability",
  weatherCode: "weather_code",
  gustKmh: "wind_gusts_10m",
  uv: "uv_index",
};
const AIR_FIELDS = { pm25: "pm2_5", ozone: "ozone" };

const numberOrNull = (value) => (isMissing(value) ? null : value);

function parseForecast(response, fields) {
  const hourly = response?.hourly;
  const utcOffsetSeconds = response?.utc_offset_seconds;
  if (!Array.isArray(hourly?.time) || isMissing(utcOffsetSeconds)) return null;
  const hours = hourly.time.map((time, index) => {
    const values = Object.entries(fields).map(([name, apiName]) => [
      name,
      numberOrNull(hourly[apiName]?.[index]),
    ]);
    return { time, ...Object.fromEntries(values) };
  });
  return { utcOffsetSeconds, hours };
}

export const parseWeather = (response) => parseForecast(response, WEATHER_FIELDS);

export const parseAir = (response) => parseForecast(response, AIR_FIELDS);

export function parseStation(response) {
  if (response?.status !== "ok") return null;
  const { city, iaqi, time, attributions } = response.data ?? {};
  const [latitude, longitude] = Array.isArray(city?.geo) ? city.geo : [];
  return {
    name: city?.name ?? null,
    latitude: numberOrNull(latitude),
    longitude: numberOrNull(longitude),
    measuredAtMs: zonedToEpochMs(time?.iso),
    pm25: aqiToPm25(iaqi?.pm25?.v),
    credits: Array.isArray(attributions) ? attributions.map(({ name }) => name) : [],
  };
}
