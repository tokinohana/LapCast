import assert from "node:assert/strict";
import { test } from "node:test";
import { accuracyView } from "../src/accuracy-view.js";

const summaryOf = (changes) => ({
  count: 0,
  needed: 30,
  forecastRight: 0,
  baselineRight: 0,
  likelyGood: 0,
  likelyGoodSkipped: 0,
  leavesOutPm25: false,
  ...changes,
});

test("without comparisons there are no results, only how to get them", () => {
  const { progress, rows, conclusion } = accuracyView(summaryOf({}));
  assert.equal(progress, "0 of 30 comparisons");
  assert.deepEqual(rows, []);
  assert.match(conclusion, /Open LapCast once a day/);
});

test("results show how often each was right", () => {
  const { progress, rows, conclusion } = accuracyView(
    summaryOf({
      count: 12,
      forecastRight: 9,
      baselineRight: 7,
      likelyGood: 8,
      likelyGoodSkipped: 1,
    }),
  );
  assert.equal(progress, "12 of 30 comparisons");
  assert.deepEqual(
    rows.map(({ value }) => value),
    ["9 of 12", "7 of 12", "1 of 8"],
  );
  assert.match(conclusion, /Too early to judge/);
});

test("from 30 on it says whether the calendar uses PM2.5", () => {
  const enough = { count: 41, forecastRight: 30, baselineRight: 20 };
  const good = accuracyView(summaryOf(enough));
  assert.equal(good.progress, "41 comparisons");
  assert.match(good.conclusion, /so the calendar uses it/);
  const bad = accuracyView(summaryOf({ ...enough, leavesOutPm25: true }));
  assert.match(bad.conclusion, /so the calendar leaves it out/);
});
