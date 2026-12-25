import { pm25FromNow } from "./air.js";
import { calendarHours } from "./calendar-hours.js";
import { hourList } from "./hour-list.js";
import { HOUR } from "./hours.js";
import { nowVerdict } from "./now.js";
import { parseAir, parseStation, parseWeather } from "./parse.js";
import { chooseStation, stationIssue, stationReading } from "./station.js";
import { settingsBasis } from "./status.js";
import { placeTime, toMinutes } from "./time.js";
import { hourVerdict } from "./verdict.js";
import { bestWindows } from "./windows.js";

const CALENDAR_DAYS = 5;

function withStation(hours, station, now) {
  const currentHour = Math.floor(toMinutes(now) / HOUR) * HOUR;
  const first = hours.findIndex(({ start }) => toMinutes(start) === currentHour);
  if (first === -1) return hours;
  const pm25 = pm25FromNow({
    station: station?.pm25 ?? null,
    model: hours.slice(first).map((hour) => hour.pm25),
  });
  return hours.map((hour, index) =>
    index < first ? hour : { ...hour, pm25: pm25[index - first] },
  );
}

const judged = (limits) => (hour) => ({
  ...hour,
  ...hourVerdict(hour, limits, hour.adjacentStorm),
});

// Returns null when neither forecast can be read, so the caller keeps its old snapshot.
export function buildSnapshot({ nowMs, place, responses, settings, leavesOutPm25 = false }) {
  const weather = parseWeather(responses.weather);
  const air = parseAir(responses.air);
  const utcOffsetSeconds = (weather ?? air)?.utcOffsetSeconds;
  if (utcOffsetSeconds === undefined) return null;

  const now = placeTime(nowMs, utcOffsetSeconds);
  const readings = responses.stations
    .map(parseStation)
    .filter((station) => station !== null)
    .map((station) => stationReading(station, place, utcOffsetSeconds));
  const station = chooseStation(readings, now);

  const basis = settingsBasis(settings);
  const { limits, runMinutes, allowedRanges } = basis;
  const hours = withStation(hourList(weather, air), station, now).map(judged(limits));

  return {
    fetchedAt: now,
    utcOffsetSeconds,
    place,
    basis,
    leavesOutPm25,
    now: {
      ...nowVerdict({
        now,
        runMinutes,
        stationValid: station !== null,
        forecastFetchedAt: now,
        hours,
      }),
      station,
      stationIssue: stationIssue(responses.stations, readings, now),
    },
    hours: hours.map(({ start, verdict, reason, factors }) => ({
      start,
      verdict,
      reason,
      factors,
    })),
    windows: bestWindows({
      now,
      runMinutes,
      allowedRanges,
      pm25SkipLimit: leavesOutPm25 ? null : limits.pm25.skip,
      days: CALENDAR_DAYS,
      hours: calendarHours({ fetchedAt: now, now: { station }, leavesOutPm25, hours }),
    }),
  };
}
