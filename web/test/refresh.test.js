import assert from "node:assert/strict";
import { test } from "node:test";
import { refresh } from "../src/refresh.js";
import { createStorage } from "../src/storage.js";
import { readFixture } from "./fixtures.js";

const NOW_MS = Date.UTC(2026, 11, 24, 5, 32);
const MONAS = { latitude: -6.17539, longitude: 106.82715 };
const MANUAL_PLACE = { name: "Bandung", latitude: -6.92, longitude: 107.61 };
const TOKEN = "made-up-token";

const HOSTS = {
  weather: "api.open-meteo.com",
  air: "air-quality-api.open-meteo.com",
  station: "api.waqi.info",
};

function memoryStore() {
  const items = new Map();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, String(value)),
  };
}

const located = { getCurrentPosition: (resolve) => resolve({ coords: MONAS }) };
const failing = (code) => ({ getCurrentPosition: (_resolve, reject) => reject({ code }) });
const DENIED = failing(1);
const TIMED_OUT = failing(3);

function fakeFetch(broken = {}) {
  const urls = [];
  const bodies = {
    [HOSTS.weather]: readFixture("open-meteo-weather.json"),
    [HOSTS.air]: readFixture("open-meteo-air.json"),
    [HOSTS.station]: readFixture("waqi-station.json"),
  };
  const fetch = async (url) => {
    urls.push(url);
    const { hostname } = new URL(url);
    if (Object.hasOwn(broken, hostname)) return broken[hostname]();
    return { ok: true, json: async () => bodies[hostname] };
  };
  return { fetch, urls };
}

const offline = () => {
  throw new TypeError("Failed to fetch");
};
const serverError = () => ({ ok: false, json: async () => ({}) });
const notJson = () => ({
  ok: true,
  json: async () => {
    throw new SyntaxError("Unexpected token");
  },
});

function setUp({ settings = {}, broken = {}, geolocation = located } = {}) {
  const storage = createStorage(() => store);
  const store = memoryStore();
  storage.saveSettings({ ...storage.loadSettings(), token: TOKEN, ...settings });
  const { fetch, urls } = fakeFetch(broken);
  const run = (changes = {}) =>
    refresh({ storage, geolocation, fetch, clock: () => NOW_MS, ...changes });
  return { storage, store, urls, run };
}

test("a normal refresh saves and returns the snapshot", async () => {
  const { storage, run } = setUp();
  const { status, snapshot } = await run();
  assert.equal(status, "updated");
  assert.equal(snapshot.now.station.name, "The Pakubuwono Menteng");
  assert.deepEqual(storage.loadSnapshot(), JSON.parse(JSON.stringify(snapshot)));
});

test("requests carry coordinates rounded to 2 decimals", async () => {
  const { urls, run } = setUp();
  await run();
  assert.equal(urls.length, 4);
  for (const url of urls) assert.doesNotMatch(url, /6\.175|106\.827/);
  assert.match(urls[0], /latitude=-6\.18&longitude=106\.83/);
  assert.ok(urls.some((url) => url.includes("/geo:-6.18;106.83/")));
});

test("the saved place is rounded to 2 decimals", async () => {
  const { run } = setUp();
  const { place } = (await run()).snapshot;
  assert.deepEqual([place.latitude, place.longitude], [-6.18, 106.83]);
});

test("a precise manual place is rounded in requests", async () => {
  const manualPlace = { name: "Exact", latitude: -6.92345, longitude: 107.61234 };
  const { urls, run } = setUp({ settings: { manualPlace }, geolocation: DENIED });
  await run();
  for (const url of urls) assert.doesNotMatch(url, /6\.923|107\.612/);
});

test("an HTTP error is a failure even if its body looks valid", async () => {
  const errorWithBody = () => ({ ok: false, json: async () => readFixture("waqi-station.json") });
  const { run } = setUp({ broken: { [HOSTS.station]: errorWithBody } });
  assert.equal((await run()).snapshot.now.station, null);
});

test("all requests start before any has finished", async () => {
  const { run } = setUp();
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  let started = 0;
  const finished = run({
    fetch: async () => {
      started += 1;
      await gate;
      return { ok: false };
    },
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(started, 4);
  release();
  await finished;
});

test("a request that never answers times out", async () => {
  const { run } = setUp();
  const hang = (_url, { signal }) =>
    new Promise((_resolve, reject) => {
      // Keeps the test process alive: the abort timer alone does not.
      const alive = setInterval(() => {}, 1000);
      signal.addEventListener("abort", () => {
        clearInterval(alive);
        reject(signal.reason);
      });
    });
  assert.equal((await run({ fetch: hang, timeoutMs: 5 })).status, "failed");
});

test("no internet keeps the old snapshot and its expiry", async () => {
  const { storage, run } = setUp();
  const { snapshot: old } = await run();
  const { status, snapshot } = await run({
    fetch: async () => offline(),
    clock: () => NOW_MS + 60 * 60_000,
  });
  assert.equal(status, "failed");
  assert.deepEqual(snapshot, JSON.parse(JSON.stringify(old)));
  assert.equal(storage.loadSnapshot().now.validUntil, old.now.validUntil);
});

test("no internet on the first run gives no snapshot, not a crash", async () => {
  const { run } = setUp();
  assert.deepEqual(await run({ fetch: async () => offline() }), {
    status: "failed",
    snapshot: null,
  });
});

for (const [name, failure] of Object.entries({ offline, serverError, notJson })) {
  test(`WAQI failing (${name}) falls back to the model without a station`, async () => {
    const { run } = setUp({ broken: { [HOSTS.station]: failure } });
    const { status, snapshot } = await run();
    assert.equal(status, "updated");
    assert.equal(snapshot.now.station, null);
    assert.notEqual(snapshot.now.verdict, "GO");
  });

  test(`weather failing (${name}) gives NO_DATA`, async () => {
    const { run } = setUp({ broken: { [HOSTS.weather]: failure } });
    const { status, snapshot } = await run();
    assert.equal(status, "updated");
    assert.equal(snapshot.now.verdict, "NO_DATA");
  });

  test(`air forecast failing (${name}) gives NO_DATA for a run past this hour`, async () => {
    const { run } = setUp({ broken: { [HOSTS.air]: failure } });
    assert.equal((await run()).snapshot.now.verdict, "NO_DATA");
  });
}

test("without a token WAQI is never called", async () => {
  const { urls, run } = setUp({ settings: { token: "" } });
  const { snapshot } = await run();
  assert.ok(urls.every((url) => !url.includes(HOSTS.station)));
  assert.equal(snapshot.now.station, null);
});

test("location denied asks for a manual place", async () => {
  const { urls, run } = setUp({ geolocation: DENIED });
  assert.deepEqual(await run(), { status: "needsPlace", snapshot: null });
  assert.equal(urls.length, 0);
});

for (const [name, geolocation] of Object.entries({ denied: DENIED, "not supported": undefined })) {
  test(`location ${name} uses the manual place`, async () => {
    const { run } = setUp({ settings: { manualPlace: MANUAL_PLACE } });
    assert.deepEqual((await run({ geolocation })).snapshot.place, MANUAL_PLACE);
  });
}

test("location timing out uses the last saved place, not the manual one", async () => {
  const { run } = setUp({ settings: { manualPlace: MANUAL_PLACE } });
  const { snapshot: first } = await run();
  const { status, snapshot } = await run({ geolocation: TIMED_OUT });
  assert.equal(status, "updated");
  assert.equal(first.place.name, "Current location");
  assert.deepEqual(snapshot.place, { ...first.place, name: "Last known location" });
});

for (const [name, geolocation] of Object.entries({ denied: DENIED, "not supported": undefined })) {
  test(`location ${name} does not reuse the last saved place`, async () => {
    const { run } = setUp({ settings: { manualPlace: MANUAL_PLACE } });
    await run();
    assert.deepEqual((await run({ geolocation })).snapshot.place, MANUAL_PLACE);
  });
}

test("location timing out on the first run uses the manual place if there is one", async () => {
  const { run } = setUp({ settings: { manualPlace: MANUAL_PLACE }, geolocation: TIMED_OUT });
  assert.deepEqual((await run()).snapshot.place, MANUAL_PLACE);
});

test("location timing out on the first run asks for a manual place", async () => {
  const { run } = setUp({ geolocation: TIMED_OUT });
  assert.equal((await run()).status, "needsPlace");
});

test("the first run waits longer for a location than later ones", async () => {
  const { run } = setUp();
  const timeouts = [];
  const geolocation = {
    getCurrentPosition: (resolve, _reject, { timeout }) => {
      timeouts.push(timeout);
      resolve({ coords: MONAS });
    },
  };
  await run({ geolocation });
  await run({ geolocation });
  assert.deepEqual(timeouts, [10_000, 5_000]);
});

test("each refresh is added to the accuracy log", async () => {
  const { storage, run } = setUp();
  await run();
  const { forecasts, readings } = storage.loadAccuracyLog();
  assert.equal(forecasts.length, 1);
  assert.deepEqual(
    readings.map(({ station }) => station),
    ["The Pakubuwono Menteng"],
  );
});

test("a failed refresh leaves the accuracy log alone", async () => {
  const { storage, run } = setUp();
  await run();
  const before = storage.loadAccuracyLog();
  await run({ fetch: async () => offline(), clock: () => NOW_MS + 60 * 60_000 });
  assert.deepEqual(storage.loadAccuracyLog(), before);
});

const comparisonsOf = (count, forecast) =>
  Array.from({ length: count }, () => ({
    station: "Menteng",
    measuredAt: "2026-12-01T05:00",
    actual: 10,
    forecast,
    forecastVerdict: "GO",
    baseline: 10,
  }));

test("a forecast that does not beat the baseline is left out of the calendar", async () => {
  const leavesOut = async (count, forecast, settings) => {
    const { storage, run } = setUp({ settings });
    storage.saveAccuracyLog({
      ...storage.loadAccuracyLog(),
      comparisons: comparisonsOf(count, forecast),
    });
    return (await run()).snapshot.leavesOutPm25;
  };
  assert.equal(await leavesOut(29, 80), false);
  assert.equal(await leavesOut(30, 80), true);
});

test("the 30th comparison counts in the refresh that makes it", async () => {
  const { storage, run } = setUp();
  await run({ clock: () => NOW_MS });
  const [reading] = storage.loadAccuracyLog().readings;
  const dayBefore = (time) => time.replace("12-24", "12-23");
  storage.saveAccuracyLog({
    forecasts: [
      {
        fetchedAt: dayBefore(reading.measuredAt),
        latitude: -6.18,
        longitude: 106.83,
        hours: [{ start: "2026-12-24T12:00", verdict: "GO", pm25: 80 }],
      },
    ],
    readings: [{ ...reading, measuredAt: dayBefore(reading.measuredAt) }],
    comparisons: comparisonsOf(29, 80),
  });
  const { snapshot } = await run();
  assert.equal(storage.loadAccuracyLog().comparisons.length, 30);
  assert.equal(snapshot.leavesOutPm25, true);
});
