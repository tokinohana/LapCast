import assert from "node:assert/strict";
import { test } from "node:test";
import { accuracySummary, EMPTY_LOG, logRefresh } from "../src/core/accuracy.js";
import { toLocalTime, toMinutes } from "../src/core/time.js";

const HOUR = 60;
const MONAS = { name: "Monas", latitude: -6.18, longitude: 106.83 };
const BANDUNG = { name: "Bandung", latitude: -6.92, longitude: 107.61 };
const DAY_ONE = "2027-01-10T05:40";

const later = (time, hours) => toLocalTime(toMinutes(time) + hours * HOUR);

// The forecast for each hour is its number of hours after the first hour, plus `base`.
function snapshotAt(fetchedAt, { base = 0, reading = {}, place = MONAS, verdict = "GO" } = {}) {
  const first = toMinutes(`${fetchedAt.slice(0, 13)}:00`);
  return {
    fetchedAt,
    place,
    now: {
      station: reading && { name: "Menteng", measuredAt: fetchedAt, pm25: 20, ...reading },
    },
    hours: Array.from({ length: 48 }, (_, index) => ({
      start: toLocalTime(first + index * HOUR),
      verdict,
      factors: [{ factor: "pm25", value: base + index, verdict: "GO" }],
    })),
  };
}

const logAll = (...snapshots) => snapshots.reduce(logRefresh, EMPTY_LOG);
const comparisonsOf = (...snapshots) => logAll(...snapshots).comparisons;

test("the same time a day later gives one comparison", () => {
  const comparisons = comparisonsOf(
    snapshotAt(DAY_ONE, { reading: { pm25: 12 } }),
    snapshotAt(later(DAY_ONE, 24), { reading: { pm25: 60 } }),
  );
  assert.deepEqual(comparisons, [
    {
      station: "Menteng",
      measuredAt: "2027-01-11T05:40",
      actual: 60,
      forecast: 24,
      forecastVerdict: "GO",
      baseline: 12,
    },
  ]);
});

test("a first refresh has nothing to compare with", () => {
  assert.deepEqual(comparisonsOf(snapshotAt(DAY_ONE)), []);
});

test("the forecast must be 18 to 30 hours old, both included", () => {
  const measuredAt = later(DAY_ONE, 30);
  const count = (hoursEarlier) =>
    comparisonsOf(
      snapshotAt(later(measuredAt, -hoursEarlier), { reading: null }),
      // A reading alone, so that only the age of the forecast is tested.
      { ...snapshotAt(later(measuredAt, -24)), hours: [] },
      snapshotAt(measuredAt),
    ).length;
  assert.deepEqual([31, 30.02, 30, 18, 17.98, 17].map(count), [0, 0, 1, 1, 0, 0]);
});

test("the baseline must be 23 to 25 hours old, both included", () => {
  const measuredAt = later(DAY_ONE, 30);
  const count = (hoursEarlier) =>
    comparisonsOf(
      snapshotAt(later(measuredAt, -28), { reading: null }),
      { ...snapshotAt(later(measuredAt, -hoursEarlier)), hours: [] },
      snapshotAt(measuredAt),
    ).length;
  assert.deepEqual([25.02, 25, 23, 22.98].map(count), [0, 1, 1, 0]);
});

test("an old reading is compared with the hour it was measured in", () => {
  const [{ forecast, measuredAt }] = comparisonsOf(
    snapshotAt(DAY_ONE),
    snapshotAt("2027-01-11T07:10", { reading: { measuredAt: "2027-01-11T05:50" } }),
  );
  assert.equal(measuredAt, "2027-01-11T05:50");
  assert.equal(forecast, 24);
});

test("the forecast and baseline closest to 24 hours are used", () => {
  const [{ forecast, baseline }] = comparisonsOf(
    snapshotAt("2027-01-10T01:00", { base: 100, reading: { pm25: 1 } }),
    snapshotAt("2027-01-10T05:00", { base: 200, reading: { pm25: 2 } }),
    snapshotAt("2027-01-10T05:50", { base: 300, reading: { pm25: 3 } }),
    snapshotAt("2027-01-10T09:00", { base: 400, reading: { pm25: 4 } }),
    snapshotAt("2027-01-11T05:40"),
  );
  assert.deepEqual([forecast, baseline], [324, 3]);
});

test("of two forecasts equally close to 24 hours the older is used", () => {
  const [{ forecast }] = comparisonsOf(
    snapshotAt("2027-01-10T05:10", { base: 100 }),
    snapshotAt("2027-01-10T06:10", { base: 200 }),
    snapshotAt("2027-01-11T05:40"),
  );
  assert.equal(forecast, 124);
});

test("refreshing again within the hour does not count twice", () => {
  const day = snapshotAt(DAY_ONE);
  const next = later(DAY_ONE, 24);
  assert.equal(comparisonsOf(day, snapshotAt(next), snapshotAt(next)).length, 1);
  assert.equal(comparisonsOf(day, snapshotAt(next), snapshotAt("2027-01-11T05:55")).length, 1);
  assert.equal(comparisonsOf(day, snapshotAt(next), snapshotAt("2027-01-11T06:05")).length, 2);
});

test("another station is no baseline", () => {
  const other = snapshotAt(DAY_ONE, { reading: { name: "Elsewhere" } });
  assert.deepEqual(comparisonsOf(other, snapshotAt(later(DAY_ONE, 24))), []);
});

test("stations without a name are not taken for the same station", () => {
  const unnamed = { reading: { name: null } };
  const comparisons = comparisonsOf(
    snapshotAt(DAY_ONE, unnamed),
    snapshotAt(later(DAY_ONE, 24), unnamed),
  );
  assert.deepEqual(comparisons, []);
});

test("a forecast for another place is not used", () => {
  const elsewhere = snapshotAt(DAY_ONE, { place: BANDUNG });
  assert.deepEqual(comparisonsOf(elsewhere, snapshotAt(later(DAY_ONE, 24))), []);
});

test("without a valid station there is no comparison", () => {
  const next = snapshotAt(later(DAY_ONE, 24), { reading: null });
  assert.deepEqual(comparisonsOf(snapshotAt(DAY_ONE), next), []);
});

test("an hour without a PM2.5 forecast is missing, not 0", () => {
  const day = snapshotAt(DAY_ONE);
  const hours = day.hours.map((hour) => ({
    ...hour,
    factors: [{ factor: "pm25", value: null, verdict: "NO_DATA" }],
  }));
  assert.deepEqual(comparisonsOf({ ...day, hours }, snapshotAt(later(DAY_ONE, 24))), []);
});

test("a forecast of 0 is a real value", () => {
  const [{ forecast }] = comparisonsOf(
    snapshotAt(DAY_ONE, { base: -24 }),
    snapshotAt(later(DAY_ONE, 24)),
  );
  assert.equal(forecast, 0);
});

test("the verdict shown with the forecast is kept", () => {
  const [{ forecastVerdict }] = comparisonsOf(
    snapshotAt(DAY_ONE, { verdict: "CAUTION" }),
    snapshotAt(later(DAY_ONE, 24)),
  );
  assert.equal(forecastVerdict, "CAUTION");
});

test("old forecasts and readings are dropped, comparisons stay", () => {
  const daily = Array.from({ length: 10 }, (_, day) => snapshotAt(later(DAY_ONE, day * 24)));
  const { forecasts, readings, comparisons } = logAll(...daily);
  assert.equal(comparisons.length, 9);
  assert.equal(forecasts.length, 2);
  assert.equal(readings.length, 2);
});

test("a reading that arrives two hours late still finds its forecast and baseline", () => {
  const comparisons = comparisonsOf(
    { ...snapshotAt("2027-01-09T23:40"), now: { station: null } },
    { ...snapshotAt("2027-01-10T04:40"), hours: [] },
    snapshotAt("2027-01-11T06:00", { reading: null }),
    snapshotAt("2027-01-11T07:30", { reading: { measuredAt: "2027-01-11T05:40" } }),
  );
  assert.equal(comparisons.length, 1);
});

test("the newest 1,000 comparisons are kept", () => {
  const comparisons = Array.from({ length: 1000 }, (_, index) => ({
    station: "Menteng",
    measuredAt: later("2026-01-01T00:00", index),
  }));
  const { comparisons: kept } = [snapshotAt(DAY_ONE), snapshotAt(later(DAY_ONE, 24))].reduce(
    logRefresh,
    { ...EMPTY_LOG, comparisons },
  );
  assert.equal(kept.length, 1000);
  assert.equal(kept[0].measuredAt, "2026-01-01T01:00");
  assert.equal(kept.at(-1).measuredAt, "2027-01-11T05:40");
});

const LIMITS = { caution: 35.5, skip: 55.5 };
const GOOD = 10;
const BAD = 80;
const repeat = (count, comparison) => Array.from({ length: count }, () => comparison);
const compared = (actual, forecast, baseline, forecastVerdict = "GO") => ({
  station: "Menteng",
  measuredAt: DAY_ONE,
  actual,
  forecast,
  forecastVerdict,
  baseline,
});

test("hit rates compare bands, not values", () => {
  const summary = accuracySummary(
    [compared(36, 54, 34), compared(35.49, 0, 35.5), compared(90, 60, 200, "SKIP")],
    LIMITS,
  );
  assert.equal(summary.count, 3);
  assert.equal(summary.forecastRight, 3);
  assert.equal(summary.baselineRight, 1);
});

test("changed limits judge old comparisons again", () => {
  const comparisons = [compared(20, 10, 25)];
  assert.equal(accuracySummary(comparisons, LIMITS).forecastRight, 1);
  const stricter = accuracySummary(comparisons, { caution: 15, skip: 35.5 });
  assert.deepEqual([stricter.forecastRight, stricter.baselineRight], [0, 1]);
});

test("Likely good hours that turned out SKIP are counted", () => {
  const { likelyGood, likelyGoodSkipped } = accuracySummary(
    [
      compared(BAD, GOOD, GOOD),
      compared(40, GOOD, GOOD),
      compared(GOOD, GOOD, GOOD),
      compared(BAD, GOOD, GOOD, "CAUTION"),
      compared(BAD, BAD, GOOD, "SKIP"),
    ],
    LIMITS,
  );
  assert.deepEqual([likelyGood, likelyGoodSkipped], [3, 1]);
});

test("PM2.5 is left out from 30 comparisons, unless the forecast beats the baseline", () => {
  const tie = compared(GOOD, GOOD, GOOD);
  const forecastWins = compared(GOOD, GOOD, BAD);
  const baselineWins = compared(GOOD, BAD, GOOD);
  const leavesOut = (...comparisons) => accuracySummary(comparisons.flat(), LIMITS).leavesOutPm25;
  assert.equal(leavesOut([]), false);
  assert.equal(leavesOut(repeat(29, baselineWins)), false);
  assert.equal(leavesOut(repeat(30, baselineWins)), true);
  assert.equal(leavesOut(repeat(30, tie)), true);
  assert.equal(leavesOut(repeat(29, tie), forecastWins), false);
  assert.equal(leavesOut(repeat(28, tie), forecastWins, baselineWins), true);
});

test("while PM2.5 is left out, the log keeps its forecast and the verdict that was shown", () => {
  const snapshot = snapshotAt(DAY_ONE, { base: BAD, verdict: "SKIP" });
  const hours = snapshot.hours.map((hour) => ({
    ...hour,
    reason: "pm25",
    factors: [
      { factor: "thunderstorm", value: 1, verdict: "GO" },
      { factor: "pm25", value: BAD, verdict: "SKIP" },
      { factor: "apparentTemp", value: 27, verdict: "GO" },
      { factor: "rainMm", value: 0, verdict: "GO" },
    ],
  }));
  const loggedHour = (changes) =>
    logRefresh(EMPTY_LOG, { ...snapshot, hours, ...changes }).forecasts[0].hours[0];
  const { verdict, pm25 } = loggedHour({ leavesOutPm25: true });
  assert.deepEqual([verdict, pm25], ["GO", BAD]);
  assert.equal(loggedHour({}).verdict, "SKIP");
});
