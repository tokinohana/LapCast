import assert from "node:assert/strict";
import { test } from "node:test";
import { hourList } from "../src/core/hour-list.js";
import { parseAir, parseStation, parseWeather } from "../src/core/parse.js";
import { chooseStation, distanceKm, isValidReading } from "../src/core/station.js";
import { readFixture } from "./fixtures.js";
import { assertClose, loadVectors } from "./vectors.js";

for (const { name, now, reading, valid } of loadVectors("station")) {
  test(`station: ${name}`, () => {
    assert.equal(isValidReading(reading, now), valid);
  });
}

for (const { name, weather, air, expected } of loadVectors("hour_list")) {
  test(`hour_list: ${name}`, () => {
    assert.deepEqual(hourList(parseWeather(weather), parseAir(air)), expected);
  });
}

test("saved weather and air responses give 144 hours, with nulls kept", () => {
  const hours = hourList(
    parseWeather(readFixture("open-meteo-weather.json")),
    parseAir(readFixture("open-meteo-air.json")),
  );
  assert.equal(hours.length, 144);
  assert.equal(hours[115].pm25 === null, false);
  assert.equal(hours[116].pm25, null);
  assert.equal(hours[7].start, "2026-12-24T07:00");
  assert.equal(hours[7].weatherCode, 95);
  assert.deepEqual(
    hours.slice(5, 10).map(({ adjacentStorm }) => adjacentStorm),
    [false, true, false, true, false],
  );
});

test("saved station response is read in full", () => {
  const station = parseStation(readFixture("waqi-station.json"));
  assert.equal(station.name, "The Pakubuwono Menteng");
  assert.equal(station.measuredAtMs, Date.UTC(2026, 11, 24, 5, 20, 0));
  assertClose(station.pm25, 4.5);
  assert.deepEqual(station.credits, ["Nafas", "World Air Quality Index Project"]);
});

for (const [name, response] of Object.entries({
  "a WAQI error": { status: "error", data: "Invalid key" },
  nothing: null,
  text: "oops",
})) {
  test(`${name} is not a station`, () => assert.equal(parseStation(response), null));
  test(`${name} is not a forecast`, () => assert.equal(parseWeather(response), null));
}

test("a station response with no details gives an invalid reading, not a crash", () => {
  const { pm25, latitude, measuredAtMs } = parseStation({ status: "ok", data: {} });
  assert.deepEqual([pm25, latitude, measuredAtMs], [null, null, null]);
});

test("a station time without a zone is unknown", () => {
  const response = readFixture("waqi-station.json");
  response.data.time.iso = "2026-12-24T12:20:00";
  assert.equal(parseStation(response).measuredAtMs, null);
});

test("a forecast field that is absent becomes null", () => {
  const response = readFixture("open-meteo-weather.json");
  delete response.hourly.uv_index;
  assert.equal(parseWeather(response).hours[0].uv, null);
});

test("distance matches a known pair of cities", () => {
  const jakarta = { latitude: -6.2, longitude: 106.82 };
  const singapore = { latitude: 1.35, longitude: 103.82 };
  assert.ok(Math.abs(distanceKm(jakarta, singapore) - 903) < 10);
  assert.equal(distanceKm(jakarta, jakarta), 0);
});

test("the first valid station in order wins", () => {
  const now = "2027-01-10T05:40";
  const reading = (name, km) => ({ name, distanceKm: km, pm25: 20, measuredAt: now });
  assert.equal(
    chooseStation([reading("far", 12), reading("a", 9), reading("b", 1)], now).name,
    "a",
  );
  assert.equal(chooseStation([reading("far", 12)], now), null);
});
