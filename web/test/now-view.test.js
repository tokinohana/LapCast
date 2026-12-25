import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_SETTINGS } from "../src/core/settings.js";
import { buildSnapshot } from "../src/core/snapshot.js";
import { isExpired, isFresh } from "../src/core/status.js";
import { nowView } from "../src/now-view.js";
import { readFixture } from "./fixtures.js";

const MINUTE = 60_000;
const OFFSET_SECONDS = 25_200;
// 05:40 in Jakarta.
const NOW_MS = Date.UTC(2026, 11, 23, 22, 40);
const HOURS_PER_DAY = 24;
const MONAS = { name: "Monas", latitude: -6.18, longitude: 106.83 };

const CLEAR = {
  apparent_temperature: 29,
  precipitation: 0,
  precipitation_probability: 10,
  weather_code: 1,
  wind_gusts_10m: 10,
  uv_index: 1,
};

// `at` overrides one API value at one API hour, for example { "07": { precipitation: 8.2 } }.
function responses({ at = {}, pm25 = () => 28.4, station = 85, weather = true, air = true } = {}) {
  const time = ["24", "25", "26", "27", "28"].flatMap((day) =>
    Array.from(
      { length: HOURS_PER_DAY },
      (_, hour) => `2026-12-${day}T${String(hour).padStart(2, "0")}:00`,
    ),
  );
  const fieldValues = (field) =>
    time.map((_, index) => at[String(index).padStart(2, "0")]?.[field] ?? CLEAR[field]);
  const waqi = readFixture("waqi-station.json");
  waqi.data.time.iso = "2026-12-24T05:15:00+07:00";
  waqi.data.iaqi.pm25.v = station;
  return {
    weather: weather && {
      utc_offset_seconds: OFFSET_SECONDS,
      hourly: {
        time,
        ...Object.fromEntries(Object.keys(CLEAR).map((field) => [field, fieldValues(field)])),
      },
    },
    air: air && {
      utc_offset_seconds: OFFSET_SECONDS,
      hourly: { time, pm2_5: time.map((_, hour) => pm25(hour)), ozone: time.map(() => 60) },
    },
    stations: station === null ? [] : [waqi],
  };
}

const snapshotOf = (options, settings = DEFAULT_SETTINGS) =>
  buildSnapshot({ nowMs: NOW_MS, place: MONAS, responses: responses(options), settings });

const viewOf = (options, { minutesLater = 0, settings = DEFAULT_SETTINGS } = {}) =>
  nowView({ snapshot: snapshotOf(options), settings, nowMs: NOW_MS + minutesLater * MINUTE });

test("GO shows the start-by time, reason, station and update time", () => {
  const view = viewOf();
  assert.equal(view.verdict, "GO");
  assert.equal(view.startBy, "Start by 07:40");
  assert.equal(view.reason, "No factor over its limit");
  assert.equal(view.station, "Menteng, 1 km");
  assert.equal(view.updated, "Updated 05:40");
  assert.equal(view.runTitle, "This run, 05:40 to 06:40");
  assert.deepEqual(
    view.rows.map(({ name, source, value, verdict }) => [name, source, value, verdict]),
    [
      ["PM2.5", "Measured, Menteng", "27.3 µg/m³", "GO"],
      ["Feels like", "Estimate", "29 °C", "GO"],
      ["Rain", "Estimate", "0 mm", "GO"],
    ],
  );
});

test("PM2.5 says Estimate when a later hour of the run is the worse one", () => {
  // 35.4 measured is GO. The model rises in the next hour, which makes that hour CAUTION.
  const [pm25] = viewOf({ station: 100, pm25: (hour) => (hour === 5 ? 20 : 22) }).rows;
  assert.deepEqual([pm25.source, pm25.verdict], ["Estimate", "CAUTION"]);
});

test("the factor behind the verdict comes first, with its limit", () => {
  const view = viewOf({ at: { "07": { precipitation: 8.2 } } });
  assert.equal(view.verdict, "SKIP");
  assert.equal(view.startBy, null);
  assert.equal(view.reason, "Rain 8.2 mm, skip from 7.6");
  assert.equal(view.shortReason, "Rain 8.2 mm");
  assert.deepEqual([view.rows[0].name, view.rows[0].isReason], ["Rain", true]);
  assert.equal(view.rows.length, 3);
});

test("a deciding factor outside the main three gets its own row", () => {
  const view = viewOf({ at: { "07": { wind_gusts_10m: 45 } } });
  assert.equal(view.reason, "Wind gusts 45 km/h, caution from 40");
  assert.equal(view.rows[0].name, "Wind gusts");
  assert.equal(view.rows.length, 4);
});

test("thunderstorms are described in words", () => {
  const during = viewOf({ at: { "07": { weather_code: 95 } } });
  assert.deepEqual([during.verdict, during.reason], ["SKIP", "Thunderstorm during this run"]);
  assert.equal(during.rows[0].value, "During the run");
  const near = viewOf({ at: { "08": { weather_code: 95 } } });
  assert.deepEqual([near.verdict, near.reason], ["CAUTION", "Thunderstorm close to this run"]);
});

test("a value just below a limit is not rounded up to it", () => {
  const view = viewOf({ at: { "05": { apparent_temperature: 31.96 } } });
  assert.equal(view.verdict, "GO");
  assert.equal(view.rows[1].value, "31.9 °C");
});

test("no station is an estimate and never GO", () => {
  const view = viewOf({ station: null });
  assert.deepEqual([view.verdict, view.reason], ["CAUTION", "No nearby station"]);
  assert.equal(view.station, "Estimate, no nearby station");
  assert.ok(view.rows.every(({ source }) => source === "Estimate"));
});

test("missing data is named and never shown as a number", () => {
  const noWeather = viewOf({ weather: null });
  assert.deepEqual([noWeather.verdict, noWeather.startBy], ["NO_DATA", null]);
  assert.equal(noWeather.reason, "Weather forecast missing");
  assert.equal(noWeather.rows[1].value, "No data");
  assert.equal(noWeather.next.text, "No data");
  assert.equal(viewOf({ air: null }).reason, "PM2.5 forecast missing");
});

test("an expired verdict is not shown anywhere", () => {
  const atLimit = viewOf({}, { minutesLater: 120 });
  assert.equal(atLimit.verdict, "GO");
  const view = viewOf({}, { minutesLater: 121 });
  assert.equal(view.isExpired, true);
  assert.deepEqual([view.verdict, view.startBy, view.reason], [null, null, null]);
  assert.ok(view.rows.every(({ verdict, isReason }) => verdict === null && !isReason));
  assert.equal(view.updated, "Updated 05:40");
});

test("an update from another day says which day", () => {
  assert.equal(viewOf({}, { minutesLater: 24 * 60 }).updated, "Updated Thu 24, 05:40");
});

test("the next window names its day and confidence", () => {
  const today = viewOf().next;
  assert.deepEqual(
    [today.text, today.shortText, today.verdict, today.confidence],
    ["Today 06:00 to 07:00", "today 06:00", "GO", "Estimate"],
  );
  const laterToday = viewOf({}, { minutesLater: 60 }).next;
  assert.equal(laterToday.text, "Tomorrow 05:00 to 06:00");
});

test("stricter settings expire a verdict judged with looser ones", () => {
  const snapshot = snapshotOf();
  const stricter = { ...DEFAULT_SETTINGS, profile: "sensitive" };
  assert.equal(isExpired(snapshot, DEFAULT_SETTINGS, NOW_MS), false);
  assert.equal(isExpired(snapshot, stricter, NOW_MS), true);
  assert.equal(isExpired(snapshot, { ...DEFAULT_SETTINGS, token: "other" }, NOW_MS), false);
});

test("a clock set back expires the verdict", () => {
  const snapshot = snapshotOf();
  assert.equal(isExpired(snapshot, DEFAULT_SETTINGS, NOW_MS - 10 * MINUTE), false);
  assert.equal(isExpired(snapshot, DEFAULT_SETTINGS, NOW_MS - 11 * MINUTE), true);
});

test("data is fresh for under 10 minutes, and only with the same settings", () => {
  const snapshot = snapshotOf();
  const fresh = (minutes, settings = DEFAULT_SETTINGS) =>
    isFresh(snapshot, settings, NOW_MS + minutes * MINUTE);
  assert.deepEqual([fresh(0), fresh(9), fresh(10)], [true, true, false]);
  assert.equal(fresh(1, { ...DEFAULT_SETTINGS, runMinutes: 90 }), false);
});

test("a snapshot survives being saved without expiring", () => {
  const saved = JSON.parse(JSON.stringify(snapshotOf()));
  assert.equal(isExpired(saved, DEFAULT_SETTINGS, NOW_MS), false);
});

test("a place other than the current location is named", () => {
  assert.equal(viewOf().place, "For Monas");
  const here = { ...snapshotOf(), place: { ...MONAS, name: "Current location" } };
  assert.equal(nowView({ snapshot: here, settings: DEFAULT_SETTINGS, nowMs: NOW_MS }).place, null);
});

test("the reason for a missing station is explained in words", () => {
  const issueText = (stationIssue) => {
    const base = snapshotOf();
    const snapshot = { ...base, now: { ...base.now, stationIssue } };
    return nowView({ snapshot, settings: DEFAULT_SETTINGS, nowMs: NOW_MS }).stationIssue;
  };
  const station = { name: "The Pakubuwono Menteng", distanceKm: 10.2 };
  assert.equal(issueText(null), null);
  // Snapshots saved by the previous version have no such field.
  assert.equal(issueText(undefined), null);
  assert.match(issueText({ kind: "tokenRejected" }), /did not accept your token/);
  assert.match(issueText({ kind: "noAnswer" }), /No air station answered/);
  assert.match(issueText({ kind: "tooFar", ...station }), /Menteng, 11 km away/);
  assert.match(issueText({ kind: "noRecentReading", ...station }), /^Menteng has no recent/);
});
