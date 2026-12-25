import assert from "node:assert/strict";
import { test } from "node:test";
import { limitsFor } from "../src/core/limits.js";
import { hourVerdict, pm25Band, withoutPm25 } from "../src/core/verdict.js";
import { loadVectors } from "./vectors.js";

for (const { name, profile, adjacentStorm, conditions, expected } of loadVectors("hour")) {
  test(`hour: ${name}`, () => {
    const { verdict, reason } = hourVerdict(conditions, limitsFor(profile), adjacentStorm);
    assert.deepEqual({ verdict, reason }, expected);
  });
}

const CLEAR_HOUR = {
  pm25: 20,
  ozone: 60,
  apparentTemp: 29,
  rainMm: 0,
  rainProb: 10,
  weatherCode: 2,
  gustKmh: 15,
  uv: 1,
};

const standardVerdict = (changes) =>
  hourVerdict({ ...CLEAR_HOUR, ...changes }, limitsFor("standard"), false);

test("factors list all eight in tie-break order", () => {
  assert.deepEqual(
    standardVerdict({}).factors.map(({ factor }) => factor),
    ["thunderstorm", "pm25", "ozone", "apparentTemp", "rainMm", "gustKmh", "rainProb", "uv"],
  );
});

test("missing optional factors are listed as NO_DATA", () => {
  const { verdict, factors } = standardVerdict({ ozone: null, uv: null });
  assert.equal(verdict, "GO");
  assert.deepEqual(
    factors.filter((result) => result.verdict === "NO_DATA"),
    [
      { factor: "ozone", value: null, verdict: "NO_DATA" },
      { factor: "uv", value: null, verdict: "NO_DATA" },
    ],
  );
});

for (const required of ["pm25", "apparentTemp", "rainMm", "weatherCode"]) {
  for (const notANumber of [undefined, Number.NaN, "20"]) {
    test(`${required} of ${typeof notANumber} ${notANumber} counts as missing`, () => {
      const { verdict, reason } = standardVerdict({ [required]: notANumber });
      assert.deepEqual({ verdict, reason }, { verdict: "NO_DATA", reason: "missing" });
    });
  }
}

test("an unknown profile is rejected", () => {
  assert.throws(() => limitsFor("relaxed"), /Unknown profile/);
});

for (const { name, profile, adjacentStorm, conditions, expected } of loadVectors(
  "hour_without_pm25",
)) {
  test(`hour_without_pm25: ${name}`, () => {
    const hour = hourVerdict(conditions, limitsFor(profile), adjacentStorm);
    const { verdict, reason, factors } = withoutPm25({ start: "2027-01-10T05:00", ...hour });
    assert.deepEqual({ verdict, reason }, expected);
    assert.ok(factors.every(({ factor }) => factor !== "pm25"));
  });
}

test("the PM2.5 band truncates first, like the hour verdict", () => {
  const { pm25 } = limitsFor("standard");
  assert.deepEqual(
    [35.49, 35.5, 55.49, 55.5].map((value) => pm25Band(value, pm25)),
    ["GO", "CAUTION", "CAUTION", "SKIP"],
  );
});
