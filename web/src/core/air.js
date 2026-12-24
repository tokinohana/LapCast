import { isMissing } from "./missing.js";

const AQI_BANDS = [
  { aqiLow: 0, aqiHigh: 50, pm25Low: 0.0, pm25High: 9.0 },
  { aqiLow: 51, aqiHigh: 100, pm25Low: 9.1, pm25High: 35.4 },
  { aqiLow: 101, aqiHigh: 150, pm25Low: 35.5, pm25High: 55.4 },
  { aqiLow: 151, aqiHigh: 200, pm25Low: 55.5, pm25High: 125.4 },
  { aqiLow: 201, aqiHigh: 300, pm25Low: 125.5, pm25High: 225.4 },
  { aqiLow: 301, aqiHigh: 500, pm25Low: 225.5, pm25High: 325.4 },
];
const MAX_AQI = 500;

const MIN_MODEL_PM25 = 5;
const MIN_RATIO = 0.5;
const MAX_RATIO = 3.0;
const HALF_LIFE_HOURS = 12;

const clamp = (value, low, high) => Math.min(Math.max(value, low), high);

export function aqiToPm25(aqi) {
  if (isMissing(aqi) || aqi < 0) return null;
  // The bands have gaps between whole numbers, so a value like 50.5 would fit none of them.
  const wholeAqi = Math.min(Math.round(aqi), MAX_AQI);
  const { aqiLow, aqiHigh, pm25Low, pm25High } = AQI_BANDS.find((band) => wholeAqi <= band.aqiHigh);
  return pm25Low + ((wholeAqi - aqiLow) / (aqiHigh - aqiLow)) * (pm25High - pm25Low);
}

export function correctPm25({ station, modelNow, model, hoursAhead }) {
  if (isMissing(model)) return null;
  if (isMissing(station) || isMissing(modelNow) || modelNow < MIN_MODEL_PM25) return model;
  const ratio = clamp(station / modelNow, MIN_RATIO, MAX_RATIO);
  return model * (1 + (ratio - 1) * 0.5 ** (hoursAhead / HALF_LIFE_HOURS));
}

export function pm25FromNow({ station, model }) {
  const modelNow = model[0];
  return model.map((modelHour, hoursAhead) =>
    hoursAhead === 0 && !isMissing(station)
      ? station
      : correctPm25({ station, modelNow, model: modelHour, hoursAhead }),
  );
}
