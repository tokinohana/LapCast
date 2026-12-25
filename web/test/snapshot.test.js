import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSnapshot } from "../src/core/snapshot.js";
import { readFixture } from "./fixtures.js";
import { assertClose } from "./vectors.js";

const MONAS = { name: "Monas", latitude: -6.18, longitude: 106.83 };
const SETTINGS = {
  profile: "standard",
  pm25Limits: null,
  runMinutes: 60,
  allowedRanges: [
    { start: "05:00", end: "08:00" },
    { start: "16:00", end: "19:00" },
  ],
};
const responses = () => ({
  weather: readFixture("open-meteo-weather.json"),
  air: readFixture("open-meteo-air.json"),
  stations: [readFixture("waqi-station.json")],
});
// 12:32 in Jakarta, twelve minutes after the made-up station reading.
const NOW_MS = Date.UTC(2026, 11, 24, 5, 32);

const snapshotWith = (changes = {}, settings = {}, nowMs = NOW_MS) =>
  buildSnapshot({
    nowMs,
    place: MONAS,
    responses: { ...responses(), ...changes },
    settings: { ...SETTINGS, ...settings },
  });

const pm25At = (snapshot, start) =>
  snapshot.hours
    .find((hour) => hour.start === start)
    .factors.find(({ factor }) => factor === "pm25").value;

test("saved responses become one snapshot in the place's own time", () => {
  const snapshot = snapshotWith();
  assert.equal(snapshot.fetchedAt, "2026-12-24T12:32");
  assert.equal(snapshot.now.station.name, "The Pakubuwono Menteng");
  assert.ok(snapshot.now.station.distanceKm < 2);
  assert.equal(snapshot.now.station.measuredAt, "2026-12-24T12:20");
  assert.equal(snapshot.windows.length, 5);
  assert.equal(snapshot.hours.length, 144);
});

test("the station sets the current hour and corrects only later ones", () => {
  const snapshot = snapshotWith();
  assertClose(pm25At(snapshot, "2026-12-24T12:00"), 4.5);
  // The ratio is clamped to 0.5, so one hour ahead the factor is 1 - 0.5 * 0.5 ^ (1 / 12).
  assertClose(pm25At(snapshot, "2026-12-24T13:00"), 5.3);
  assertClose(pm25At(snapshot, "2026-12-24T11:00"), 13.5);
});

test("a storm in the saved forecast is a SKIP in the hour it happens", () => {
  const { hours } = snapshotWith();
  const verdictAt = (clock) => hours.find(({ start }) => start === `2026-12-24T${clock}:00`);
  assert.equal(verdictAt("07").verdict, "SKIP");
  assert.equal(verdictAt("07").reason, "thunderstorm");
  assert.equal(verdictAt("06").verdict, "CAUTION");
  assert.equal(verdictAt("06").reason, "thunderstorm");
});

for (const [name, stations] of Object.entries({
  "no station": [],
  "a WAQI error": [{ status: "error", data: "Invalid key" }],
})) {
  test(`${name} never gives GO`, () => {
    const { now } = snapshotWith({ stations });
    assert.equal(now.station, null);
    assert.notEqual(now.verdict, "GO");
  });
}

test("a station too far from the place is not used", () => {
  const station = readFixture("waqi-station.json");
  station.data.city.geo = [1.37, 104.1];
  assert.equal(snapshotWith({ stations: [station] }).now.station, null);
});

test("without weather the verdict is NO_DATA", () => {
  const { now } = snapshotWith({ weather: null });
  assert.equal(now.verdict, "NO_DATA");
  assert.equal(now.validUntil, null);
});

test("without the air forecast a run into the next hour is NO_DATA", () => {
  assert.equal(snapshotWith({ air: null }).now.verdict, "NO_DATA");
});

test("without the air forecast a run inside the current hour uses the station", () => {
  const onTheHour = Date.UTC(2026, 11, 24, 6, 0);
  assert.notEqual(snapshotWith({ air: null }, {}, onTheHour).now.verdict, "NO_DATA");
});

test("without either forecast there is no snapshot", () => {
  assert.equal(snapshotWith({ weather: null, air: null }), null);
});

test("custom PM2.5 limits replace the profile's", () => {
  const { hours } = snapshotWith({}, { pm25Limits: { caution: 1, skip: 1.2 } });
  const noon = hours.find(({ start }) => start === "2026-12-24T12:00");
  assert.equal(noon.reason, "pm25");
  assert.equal(noon.verdict, "SKIP");
});

function clearMorning() {
  const time = Array.from(
    { length: 24 },
    (_, hour) => `2026-12-24T${String(hour).padStart(2, "0")}:00`,
  );
  const all = (value) => time.map(() => value);
  return {
    weather: {
      utc_offset_seconds: 25200,
      hourly: {
        time,
        apparent_temperature: all(27),
        precipitation: all(0),
        precipitation_probability: all(10),
        weather_code: all(1),
        wind_gusts_10m: all(10),
        uv_index: all(1),
      },
    },
    air: { utc_offset_seconds: 25200, hourly: { time, pm2_5: all(10), ozone: all(20) } },
  };
}

test("on a clear morning only a valid station allows GO", () => {
  const clear = snapshotWith(clearMorning()).now;
  assert.deepEqual([clear.verdict, clear.reason], ["GO", null]);

  const twoHoursLater = NOW_MS + 2 * 60 * 60 * 1000;
  const withoutStation = {
    "no station": snapshotWith({ ...clearMorning(), stations: [] }),
    "a WAQI error": snapshotWith({
      ...clearMorning(),
      stations: [{ status: "error", data: "Invalid key" }],
    }),
    "an old reading": snapshotWith(clearMorning(), {}, twoHoursLater),
  };
  for (const [name, { now }] of Object.entries(withoutStation)) {
    assert.deepEqual([now.verdict, now.reason], ["CAUTION", "noStation"], name);
  }
});

const issueWith = (changes, place = MONAS, nowMs = NOW_MS) =>
  buildSnapshot({
    nowMs,
    place,
    responses: { ...responses(), ...changes },
    settings: SETTINGS,
  }).now.stationIssue;

test("a snapshot says why no station was used", () => {
  const refused = { status: "error", data: "Invalid key" };
  const unknown = { status: "error", data: "Unknown station" };
  const bogor = { name: "Bogor", latitude: -6.6, longitude: 106.8 };

  assert.equal(issueWith({}), null);
  assert.equal(issueWith({ stations: [] }), null);
  assert.deepEqual(issueWith({ stations: [refused, refused] }), { kind: "tokenRejected" });
  assert.deepEqual(issueWith({ stations: [null, unknown] }), { kind: "noAnswer" });
  assert.equal(issueWith({}, MONAS, NOW_MS + 3 * 3_600_000).kind, "noRecentReading");

  const tooFar = issueWith({}, bogor);
  assert.equal(tooFar.kind, "tooFar");
  assert.equal(tooFar.name, "The Pakubuwono Menteng");
  assertClose(tooFar.distanceKm, 46.1);
});

test("the nearest station explains the problem, whatever the order", () => {
  const far = responses().stations[0];
  far.data.city = { ...far.data.city, name: "Far", geo: [1.4, 104.1] };
  const nowMs = NOW_MS + 3 * 3_600_000;
  const issue = issueWith({ stations: [far, ...responses().stations] }, MONAS, nowMs);
  assert.equal(issue.kind, "noRecentReading");
  assert.equal(issue.name, "The Pakubuwono Menteng");
});

test("left-out PM2.5 changes the windows, never the NOW verdict or the saved hours", () => {
  const dirty = clearMorning();
  dirty.air.hourly.pm2_5 = dirty.air.hourly.pm2_5.map(() => 90);
  const build = (leavesOutPm25) =>
    buildSnapshot({
      nowMs: NOW_MS,
      place: MONAS,
      responses: { ...dirty, stations: [] },
      settings: SETTINGS,
      leavesOutPm25,
    });
  const [normal, without] = [build(false), build(true)];
  assert.equal(normal.windows[0].reason, "noGoodWindow");
  assert.equal(without.windows[0].best.verdict, "GO");
  assert.equal(without.now.verdict, "SKIP");
  assert.deepEqual(without.now, normal.now);
  assert.deepEqual(without.hours, normal.hours);
  assert.deepEqual([normal.leavesOutPm25, without.leavesOutPm25], [false, true]);
});
