import assert from "node:assert/strict";
import { test } from "node:test";
import { stationCredits } from "../src/format.js";

const WAQI = "World Air Quality Index Project";

test("the station's own agency is credited, after WAQI", () => {
  assert.equal(stationCredits({ credits: ["Nafas", WAQI] }), `${WAQI}, Nafas`);
  assert.equal(stationCredits({ credits: ["BMKG", "KLHK", WAQI] }), `${WAQI}, BMKG, KLHK`);
});

test("WAQI is credited even when the station does not list it", () => {
  assert.equal(stationCredits({ credits: ["BMKG"] }), `${WAQI}, BMKG`);
});

test("without a station or its credits only WAQI is credited", () => {
  for (const station of [null, undefined, {}, { credits: [] }, { credits: [null, " "] }]) {
    assert.equal(stationCredits(station), WAQI);
  }
});

test("an agency listed twice is credited once", () => {
  assert.equal(stationCredits({ credits: ["BMKG", "BMKG"] }), `${WAQI}, BMKG`);
});
