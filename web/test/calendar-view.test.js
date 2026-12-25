import assert from "node:assert/strict";
import { test } from "node:test";
import { calendarView, hourDetails } from "../src/calendar-view.js";
import { DEFAULT_SETTINGS } from "../src/core/settings.js";
import { settingsBasis } from "../src/core/status.js";
import { nowView } from "../src/now-view.js";

const HOUR_MS = 3_600_000;
// 05:40 in Jakarta on Thursday 24 December.
const NOW_MS = Date.UTC(2026, 11, 23, 22, 40);
const DATES = ["24", "25", "26", "27", "28"].map((day) => `2026-12-${day}`);
const RAIN = { factor: "rainMm", value: 8.2, verdict: "SKIP" };

const best = (date, from, to, verdict = "GO") => ({
  date,
  best: { start: `${date}T${from}:00`, end: `${date}T${to}:00`, verdict },
  reason: null,
});
const none = (date, reason) => ({ date, best: null, reason });

const WINDOWS = [
  best(DATES[0], "06", "07"),
  best(DATES[1], "05", "07"),
  none(DATES[2], "noGoodWindow"),
  none(DATES[3], "missing"),
  none(DATES[4], "noWindow"),
];

const snapshotOf = (changes = {}) => ({
  fetchedAt: "2026-12-24T05:40",
  utcOffsetSeconds: 25_200,
  place: { name: "Monas" },
  basis: settingsBasis(DEFAULT_SETTINGS),
  now: { verdict: "GO", reason: null, validUntil: "2026-12-24T07:40", station: null },
  hours: DATES.slice(0, 4).flatMap((date) =>
    Array.from({ length: 24 }, (_, hour) => ({
      start: `${date}T${String(hour).padStart(2, "0")}:00`,
      verdict: hour === 7 ? "SKIP" : "GO",
      reason: hour === 7 ? "rainMm" : null,
      factors: [{ factor: "pm25", value: 28.4, verdict: "GO" }, ...(hour === 7 ? [RAIN] : [])],
    })),
  ),
  windows: WINDOWS,
  ...changes,
});

const viewOf = ({ hoursLater = 0, settings = DEFAULT_SETTINGS, showAll = false } = {}) =>
  calendarView({
    snapshot: snapshotOf(),
    settings,
    nowMs: NOW_MS + hoursLater * HOUR_MS,
    showAll,
  });
const verdictsAt = (view, label) =>
  view.rows.find((row) => row.label === label).cells.map(({ verdict }) => verdict);
const bestCells = (view) =>
  view.rows.flatMap(({ cells }) => cells.filter(({ isBest }) => isBest).map(({ start }) => start));

test("the calendar has 5 days, by hour, with its confidence", () => {
  const { days, rows } = viewOf();
  assert.deepEqual(
    days.map(({ label }) => label),
    ["Thu 24", "Fri 25", "Sat 26", "Sun 27", "Mon 28"],
  );
  assert.deepEqual(
    days.map(({ confidence }) => confidence),
    ["Estimate", "Estimate", "Low confidence", "Low confidence", "Low confidence"],
  );
  assert.deepEqual(
    rows.map(({ label }) => label),
    ["05:00", "06:00", "07:00", "16:00", "17:00", "18:00"],
  );
  assert.deepEqual(
    rows.filter(({ hasGapBefore }) => hasGapBefore).map(({ label }) => label),
    ["16:00"],
  );
});

test("an hour with no forecast is NO DATA, never left out", () => {
  assert.deepEqual(verdictsAt(viewOf(), "07:00"), ["SKIP", "SKIP", "SKIP", "SKIP", "NO_DATA"]);
  assert.equal(verdictsAt(viewOf(), "06:00").at(-1), "NO_DATA");
});

test("showing all hours lists the whole day without gaps", () => {
  const { rows } = viewOf({ showAll: true });
  assert.equal(rows.length, 24);
  assert.ok(rows.every(({ hasGapBefore }) => !hasGapBefore));
});

test("only hours that are completely over are past", () => {
  const view = viewOf({ showAll: true });
  assert.equal(verdictsAt(view, "04:00")[0], null);
  assert.equal(verdictsAt(view, "05:00")[0], "GO");
  assert.equal(verdictsAt(view, "04:00")[1], "GO");
});

test("the best window marks every hour it covers", () => {
  assert.deepEqual(bestCells(viewOf()), [
    "2026-12-25T05:00",
    "2026-12-24T06:00",
    "2026-12-25T06:00",
  ]);
});

test("each day names its best start, or says why there is none", () => {
  assert.deepEqual(
    viewOf().days.map((day) => day.best),
    ["06:00", "05:00", "No good window", "No data", "None"],
  );
});

test("a best window that has started is no longer marked", () => {
  assert.equal(viewOf({ hoursLater: 20 / 60 }).days[0].best, "06:00");
  const view = viewOf({ hoursLater: 1 });
  assert.equal(view.days[0].best, "Started");
  assert.ok(!bestCells(view).includes("2026-12-24T06:00"));
});

test("after midnight yesterday goes, and no day gains confidence", () => {
  const snapshot = snapshotOf({ fetchedAt: "2026-12-24T20:00" });
  const nowMs = NOW_MS + 20 * HOUR_MS;
  const { days } = calendarView({ snapshot, settings: DEFAULT_SETTINGS, nowMs, showAll: false });
  assert.deepEqual(
    days.map(({ label, confidence }) => [label, confidence]),
    [
      ["Fri 25", "Estimate"],
      ["Sat 26", "Low confidence"],
      ["Sun 27", "Low confidence"],
      ["Mon 28", "Low confidence"],
    ],
  );
});

test("the calendar and next window expire together", () => {
  const nextAt = (hoursLater, settings = DEFAULT_SETTINGS) =>
    nowView({ snapshot: snapshotOf(), settings, nowMs: NOW_MS + hoursLater * HOUR_MS }).next.text;
  const sensitive = { ...DEFAULT_SETTINGS, profile: "sensitive" };

  assert.equal(viewOf({ hoursLater: 12 }).isExpired, false);
  assert.equal(nextAt(12), "Tomorrow 05:00 to 07:00");
  for (const [hoursLater, settings] of [
    [12.1, DEFAULT_SETTINGS],
    [-0.5, DEFAULT_SETTINGS],
    [0, sensitive],
  ]) {
    assert.equal(viewOf({ hoursLater, settings }).isExpired, true);
    assert.equal(nextAt(hoursLater, settings), "No data");
  }
  assert.equal(viewOf({ hoursLater: 13 }).updated, "Updated 05:40");
});

test("details list all eight factors in order, missing ones as No data", () => {
  const details = hourDetails(snapshotOf(), "2026-12-24T07:00");
  assert.equal(details.title, "Thu 24, 07:00 to 08:00");
  assert.equal(details.verdict, "SKIP");
  assert.equal(details.confidence, "Estimate");
  assert.deepEqual(
    details.rows.map(({ name, value }) => [name, value]),
    [
      ["Thunderstorm", "No data"],
      ["PM2.5", "28.4 µg/m³"],
      ["Ozone", "No data"],
      ["Feels like", "No data"],
      ["Rain", "8.2 mm"],
      ["Wind gusts", "No data"],
      ["Chance of rain", "No data"],
      ["UV index", "No data"],
    ],
  );
  assert.deepEqual(
    details.rows.filter(({ isReason }) => isReason).map(({ factor }) => factor),
    ["rainMm"],
  );
});

test("details of an hour without any forecast are all No data", () => {
  const { verdict, confidence, rows, title } = hourDetails(snapshotOf(), "2026-12-28T23:00");
  assert.equal(title, "Mon 28, 23:00 to 00:00");
  assert.equal(verdict, "NO_DATA");
  assert.equal(confidence, "Low confidence");
  assert.ok(rows.every((row) => row.verdict === "NO_DATA" && row.value === "No data"));
});

test("only the hour of the refresh can be measured", () => {
  const station = { name: "The Pakubuwono Menteng", distanceKm: 7 };
  const snapshot = snapshotOf({ now: { ...snapshotOf().now, station } });
  const sources = (start) =>
    hourDetails(snapshot, start)
      .rows.map(({ source }) => source)
      .filter((source) => source !== null);
  assert.deepEqual(sources("2026-12-24T05:00"), ["Measured, Menteng"]);
  assert.deepEqual(sources("2026-12-24T06:00"), []);
  assert.deepEqual(sources("2026-12-25T05:00"), []);
  const withoutStation = hourDetails(snapshotOf(), "2026-12-24T05:00");
  assert.ok(withoutStation.rows.every(({ source }) => source === null));
});

test("a storm is described for the hour, not for a run", () => {
  const stormValue = (verdict) => {
    const [first, ...rest] = snapshotOf().hours;
    const storm = { factor: "thunderstorm", value: 95, verdict };
    const snapshot = snapshotOf({ hours: [{ ...first, factors: [storm] }, ...rest] });
    return hourDetails(snapshot, first.start).rows[0].value;
  };
  assert.equal(stormValue("SKIP"), "In this hour");
  assert.equal(stormValue("CAUTION"), "Near this hour");
  assert.equal(stormValue("GO"), "None");
});

// Every hour is SKIP for PM2.5 alone.
const dirtySnapshot = (changes) =>
  snapshotOf({
    hours: snapshotOf().hours.map(({ start }) => ({
      start,
      verdict: "SKIP",
      reason: "pm25",
      factors: [
        { factor: "thunderstorm", value: 1, verdict: "GO" },
        { factor: "pm25", value: 80, verdict: "SKIP" },
        { factor: "apparentTemp", value: 27, verdict: "GO" },
        { factor: "rainMm", value: 0, verdict: "GO" },
      ],
    })),
    ...changes,
  });

test("a calendar without PM2.5 judges the rest, and says so", () => {
  const viewWith = (changes) =>
    calendarView({
      snapshot: dirtySnapshot(changes),
      settings: DEFAULT_SETTINGS,
      nowMs: NOW_MS,
      showAll: false,
    });
  assert.equal(viewWith({}).leavesOutPm25, false);
  assert.equal(verdictsAt(viewWith({}), "06:00")[0], "SKIP");

  const view = viewWith({ leavesOutPm25: true });
  assert.equal(view.leavesOutPm25, true);
  assert.deepEqual(verdictsAt(view, "06:00"), ["GO", "GO", "GO", "GO", "NO_DATA"]);
});

test("details without PM2.5 leave its row out and say so", () => {
  const snapshot = dirtySnapshot({ leavesOutPm25: true });
  const { verdict, confidence, rows } = hourDetails(snapshot, "2026-12-25T06:00");
  assert.equal(verdict, "GO");
  assert.equal(confidence, "Estimate, without PM2.5");
  assert.equal(rows.length, 7);
  assert.ok(rows.every(({ factor }) => factor !== "pm25"));
});

test("an hour with a measured PM2.5 keeps it", () => {
  const station = { name: "Menteng", distanceKm: 7 };
  const now = { ...snapshotOf().now, station };
  const snapshot = dirtySnapshot({ leavesOutPm25: true, now });
  const measured = hourDetails(snapshot, "2026-12-24T05:00");
  assert.deepEqual([measured.verdict, measured.confidence], ["SKIP", "Estimate"]);
  assert.equal(measured.rows.length, 8);
  assert.equal(hourDetails(snapshot, "2026-12-24T06:00").verdict, "GO");
});

test("the next good window says when PM2.5 is left out", () => {
  const nextWith = (changes) =>
    nowView({ snapshot: snapshotOf(changes), settings: DEFAULT_SETTINGS, nowMs: NOW_MS }).next;
  assert.equal(nextWith({}).confidence, "Estimate");
  const { confidence, shortText } = nextWith({ leavesOutPm25: true });
  assert.equal(confidence, "Estimate, without PM2.5");
  assert.equal(shortText, "today 06:00, without PM2.5");
});
