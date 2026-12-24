import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_SETTINGS, normaliseSettings } from "../src/core/settings.js";
import { formFromSettings, limitWarning, rangeWarning, readForm } from "../src/settings-form.js";
import { createStorage } from "../src/storage.js";

const formWith = (changes) => ({ ...formFromSettings(DEFAULT_SETTINGS), ...changes });

test("saving an untouched form keeps the same settings", () => {
  assert.deepEqual(readForm(formWith({})), { settings: { ...DEFAULT_SETTINGS }, errors: {} });
});

test("everything the form accepts is also accepted by storage", () => {
  const { settings } = readForm(
    formWith({
      ranges: [
        { start: "22:00", end: "24:00" },
        { start: "", end: "" },
      ],
      runMinutes: " 90 ",
      profile: "sensitive",
      caution: "10,5",
      token: " made-up-token ",
      stationIds: [" A1 ", "", "A2"],
      placeName: " Bandung ",
      latitude: "-6,9234",
      longitude: "107.6123",
    }),
  );
  assert.deepEqual(settings, {
    allowedRanges: [{ start: "22:00", end: "24:00" }],
    runMinutes: 90,
    profile: "sensitive",
    pm25Limits: { caution: 10.5, skip: 35.5 },
    token: "made-up-token",
    stationIds: ["A1", "A2"],
    manualPlace: { name: "Bandung", latitude: -6.92, longitude: 107.61 },
  });
  assert.deepEqual(normaliseSettings(settings), settings);
});

const REJECTED = {
  "no range": [{ ranges: [{ start: "", end: "" }] }, "allowedRanges"],
  "half a range": [{ ranges: [{ start: "05:00", end: "" }] }, "allowedRanges"],
  "a backwards range": [{ ranges: [{ start: "08:00", end: "05:00" }] }, "allowedRanges"],
  "no run length": [{ runMinutes: "" }, "runMinutes"],
  "a run of 0": [{ runMinutes: "0" }, "runMinutes"],
  "a run in words": [{ runMinutes: "an hour" }, "runMinutes"],
  "a limit in words": [{ caution: "low" }, "pm25Limits"],
  "a limit of 0": [{ caution: "0" }, "pm25Limits"],
  "caution above skip": [{ caution: "60" }, "pm25Limits"],
  "a place without a name": [{ latitude: "-6.18", longitude: "106.83" }, "manualPlace"],
  "a place without coordinates": [{ placeName: "Monas" }, "manualPlace"],
  "swapped coordinates": [
    { placeName: "Monas", latitude: "106.83", longitude: "-6.18" },
    "manualPlace",
  ],
};
for (const [name, [changes, field]] of Object.entries(REJECTED)) {
  test(`${name} is rejected with a message`, () => {
    const { settings, errors } = readForm(formWith(changes));
    assert.equal(settings, null);
    assert.deepEqual(Object.keys(errors), [field]);
  });
}

test("only looser limits give a warning, compared with the chosen profile", () => {
  assert.equal(limitWarning(formWith({})), null);
  assert.equal(limitWarning(formWith({ caution: "30" })), null);
  assert.equal(limitWarning(formWith({ caution: "40" })), "Looser than the default of 35.5.");
  assert.equal(
    limitWarning(formWith({ caution: "40", skip: "60" })),
    "Looser than the default of 35.5 and 55.5.",
  );
  assert.equal(
    limitWarning(formWith({ profile: "sensitive", caution: "30" })),
    "Looser than the default of 9.1.",
  );
});

test("a run longer than every range gives a warning", () => {
  assert.equal(rangeWarning(formWith({ runMinutes: "180" })), null);
  assert.match(rangeWarning(formWith({ runMinutes: "181" })), /No time range is long enough/);
});

test("saving settings makes a refresh due until the next snapshot", () => {
  const items = new Map();
  const storage = createStorage(() => ({
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  }));
  assert.equal(storage.isRefreshDue(), false);
  storage.saveSettings(DEFAULT_SETTINGS);
  assert.equal(storage.isRefreshDue(), true);
  storage.saveSnapshot({});
  assert.equal(storage.isRefreshDue(), false);
});
