import assert from "node:assert/strict";
import { test } from "node:test";
import { aqiToPm25, correctPm25, pm25FromNow } from "../src/core/air.js";
import { assertClose, loadVectors } from "./vectors.js";

for (const { aqi, pm25 } of loadVectors("aqi_to_pm25")) {
  test(`aqi_to_pm25: AQI ${aqi}`, () => {
    assertClose(aqiToPm25(aqi), pm25);
  });
}

for (const { name, station, modelNow, model, hoursAhead, expected } of loadVectors("correction")) {
  test(`correction: ${name}`, () => {
    assertClose(correctPm25({ station, modelNow, model, hoursAhead }), expected);
  });
}

for (const { name, station, model, expected } of loadVectors("now_pm25")) {
  test(`now_pm25: ${name}`, () => {
    const actual = pm25FromNow({ station, model });
    assert.equal(actual.length, expected.length);
    expected.forEach((value, hour) => {
      if (value === null) assert.equal(actual[hour], null);
      else assertClose(actual[hour], value);
    });
  });
}

const NOT_READINGS = [null, undefined, Number.NaN, "60"];
const READINGS = { station: 60, modelNow: 30, model: 20, hoursAhead: 0 };

for (const invalid of [...NOT_READINGS, -1]) {
  test(`AQI of ${typeof invalid} ${invalid} gives null`, () => {
    assert.equal(aqiToPm25(invalid), null);
  });
}

test("an AQI between two bands is rounded, not lost", () => {
  assertClose(aqiToPm25(50.4), 9.0);
  assertClose(aqiToPm25(50.5), 9.1);
});

for (const invalid of NOT_READINGS) {
  const label = `${typeof invalid} ${invalid}`;

  test(`forecast hour of ${label} stays missing`, () => {
    assert.equal(correctPm25({ ...READINGS, model: invalid }), null);
  });

  test(`station of ${label} leaves the forecast unchanged`, () => {
    assert.equal(correctPm25({ ...READINGS, station: invalid }), 20);
  });

  test(`current model hour of ${label} leaves the forecast unchanged`, () => {
    assert.equal(correctPm25({ ...READINGS, modelNow: invalid }), 20);
  });
}
