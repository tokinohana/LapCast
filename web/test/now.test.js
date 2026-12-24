import assert from "node:assert/strict";
import { test } from "node:test";
import { nowVerdict } from "../src/core/now.js";
import { loadVectors } from "./vectors.js";

for (const { name, expected, ...input } of loadVectors("now")) {
  test(`now: ${name}`, () => {
    assert.deepEqual(nowVerdict(input), expected);
  });
}

const CLEAR_RUN = {
  now: "2027-01-10T05:40",
  runMinutes: 60,
  stationValid: true,
  forecastFetchedAt: "2027-01-10T05:40",
  hours: ["05", "06", "07", "08"].map((hour) => ({
    start: `2027-01-10T${hour}:00`,
    verdict: "GO",
    reason: null,
  })),
};
const OLD_FORECAST = { verdict: "NO_DATA", reason: "oldForecast", validUntil: null };

for (const unknown of [null, undefined, "", "yesterday"]) {
  test(`fetch time of ${typeof unknown} "${unknown}" is never GO`, () => {
    assert.deepEqual(nowVerdict({ ...CLEAR_RUN, forecastFetchedAt: unknown }), OLD_FORECAST);
  });
}

test("a forecast 12 hours and 1 minute old is too old", () => {
  assert.deepEqual(
    nowVerdict({ ...CLEAR_RUN, forecastFetchedAt: "2027-01-09T17:39" }),
    OLD_FORECAST,
  );
});
