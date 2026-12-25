import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_LOG } from "../src/core/accuracy.js";
import { DEFAULT_SETTINGS, normaliseSettings } from "../src/core/settings.js";
import { createStorage } from "../src/storage.js";

const storageHolding = (text) => createStorage(() => ({ getItem: () => text, setItem: () => {} }));

const UNAVAILABLE = {
  "blocked by the browser": () => {
    throw new Error("SecurityError");
  },
  absent: () => undefined,
  full: () => ({
    getItem: () => null,
    setItem: () => {
      throw new Error("QuotaExceededError");
    },
  }),
};

for (const [name, getStore] of Object.entries(UNAVAILABLE)) {
  test(`storage ${name} starts as a first run`, () => {
    const storage = createStorage(getStore);
    assert.equal(storage.loadSnapshot(), null);
    assert.deepEqual(storage.loadSettings(), DEFAULT_SETTINGS);
    assert.deepEqual(storage.loadAccuracyLog(), EMPTY_LOG);
    assert.equal(storage.saveSettings(DEFAULT_SETTINGS), false);
  });
}

for (const text of [null, "", "{broken", "null", "[]", "42", '{"fetchedAt":"2027-01-10T05:40"}']) {
  test(`saved text ${text} starts as a first run`, () => {
    assert.equal(storageHolding(text).loadSnapshot(), null);
    assert.deepEqual(storageHolding(text).loadAccuracyLog(), EMPTY_LOG);
    assert.deepEqual(storageHolding(text).loadSettings(), DEFAULT_SETTINGS);
  });
}

test("valid settings survive a round trip", () => {
  const settings = {
    profile: "sensitive",
    pm25Limits: { caution: 10, skip: 40 },
    runMinutes: 90,
    allowedRanges: [{ start: "22:00", end: "24:00" }],
    token: "made-up-token",
    stationIds: [],
    manualPlace: { name: "Monas", latitude: -6.18, longitude: 106.83 },
  };
  assert.deepEqual(normaliseSettings(JSON.parse(JSON.stringify(settings))), settings);
});

const INVALID = {
  profile: ["relaxed", "toString", null],
  pm25Limits: [
    {},
    { caution: 40 },
    { caution: "10", skip: 40 },
    { caution: 60, skip: 50 },
    { caution: 0, skip: 50 },
  ],
  runMinutes: [0, -60, "60", null, 721],
  allowedRanges: [
    [],
    [{ start: "08:00", end: "05:00" }],
    [{ start: "5:00", end: "08:00" }],
    [{ start: "05:00", end: "25:00" }],
    "05:00",
  ],
  token: [42, null],
  stationIds: ["A521365", [42], [""]],
  manualPlace: [
    { name: "x", latitude: 91, longitude: 0 },
    { name: "", latitude: 0, longitude: 0 },
    { name: "x", latitude: "1", longitude: 0 },
  ],
};

for (const [name, values] of Object.entries(INVALID)) {
  for (const value of values) {
    test(`${name} of ${JSON.stringify(value)} falls back to the default`, () => {
      assert.deepEqual(normaliseSettings({ [name]: value }), DEFAULT_SETTINGS);
    });
  }
}
