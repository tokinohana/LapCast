import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const readFixture = (name) =>
  JSON.parse(readFileSync(new URL(`../../fixtures/${name}`, import.meta.url), "utf8"));

function assertHourlyFields(response, fields) {
  const { hourly } = response;
  for (const field of fields) {
    assert.equal(hourly[field]?.length, hourly.time.length, `${field} has one value per hour`);
  }
}

test("weather fixture has every hourly field the rules need", () => {
  assertHourlyFields(readFixture("open-meteo-weather.json"), [
    "apparent_temperature",
    "precipitation",
    "precipitation_probability",
    "weather_code",
    "wind_gusts_10m",
    "uv_index",
  ]);
});

test("air fixture has every hourly field the rules need", () => {
  assertHourlyFields(readFixture("open-meteo-air.json"), ["pm2_5", "ozone"]);
});

test("station fixture has the confirmed WAQI fields", () => {
  const { status, data } = readFixture("waqi-station.json");
  assert.equal(status, "ok");
  assert.equal(typeof data.city.name, "string");
  assert.equal(data.city.geo.length, 2);
  assert.equal(typeof data.iaqi.pm25.v, "number");
  assert.ok(!Number.isNaN(Date.parse(data.time.iso)));
  assert.ok(data.attributions.length > 0);
});
