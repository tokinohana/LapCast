import assert from "node:assert/strict";
import { test } from "node:test";
import { bestWindows, nextWindow } from "../src/core/windows.js";
import { assertClose, loadVectors } from "./vectors.js";

const withoutPenalty = ({ date, best, reason }) => ({
  date,
  best: best && { start: best.start, end: best.end, verdict: best.verdict },
  reason,
});

for (const { name, expected, ...input } of loadVectors("windows")) {
  test(`windows: ${name}`, () => {
    const actual = bestWindows(input);
    assert.deepEqual(actual.map(withoutPenalty), expected.map(withoutPenalty));
    expected.forEach(({ best }, day) => {
      if (best) assertClose(actual[day].best.penalty, best.penalty);
    });
  });
}

for (const { name, now, windows, expected } of loadVectors("next_window")) {
  test(`next_window: ${name}`, () => {
    assert.deepEqual(nextWindow(windows, now), expected);
  });
}

test("a tie survives rounding noise in a three-hour mean", () => {
  const hour = (clock, pm25) => ({
    start: `2027-01-10T${clock}:00`,
    verdict: "GO",
    pm25,
    apparentTemp: 24,
    rainMm: 0,
  });
  const values = [0.1, 0.2, 0.3];
  const hours = ["05", "06", "07", "08", "09"].map((clock, index) =>
    hour(clock, values[index % values.length]),
  );
  const [{ best }] = bestWindows({
    now: "2027-01-10T04:00",
    runMinutes: 180,
    allowedRanges: [{ start: "05:00", end: "10:00" }],
    pm25SkipLimit: 1,
    days: 1,
    hours,
  });
  assert.equal(best.start, "2027-01-10T05:00");
});
