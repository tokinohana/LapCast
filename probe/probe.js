const REQUEST_TIMEOUT_MS = 10_000;
const LOCATION_TIMEOUT_MS = 15_000;
const STATION_IDS = ["A131716", "A521365"];

const tokenInput = document.querySelector("#token");
const runButton = document.querySelector("#run");
const summary = document.querySelector("#summary");
const results = document.querySelector("#results");

const roundCoordinate = (degrees) => degrees.toFixed(2);

function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not available"));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: LOCATION_TIMEOUT_MS,
      maximumAge: 0,
    });
  });
}

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

function openMeteoUrl(base, { latitude, longitude }, fields) {
  const query = new URLSearchParams({
    latitude,
    longitude,
    timezone: "auto",
    forecast_days: "6",
    ...fields,
  });
  return `${base}?${query}`;
}

async function checkWeather(place) {
  const data = await getJson(
    openMeteoUrl("https://api.open-meteo.com/v1/forecast", place, {
      hourly:
        "apparent_temperature,precipitation,precipitation_probability,weather_code,wind_gusts_10m,uv_index",
      daily: "sunrise,sunset",
    }),
  );
  return `${data.hourly.time.length} hours received`;
}

async function checkAirForecast(place) {
  const data = await getJson(
    openMeteoUrl("https://air-quality-api.open-meteo.com/v1/air-quality", place, {
      hourly: "pm2_5,ozone",
    }),
  );
  return `${data.hourly.time.length} hours received`;
}

async function checkStation(feed, token) {
  const body = await getJson(
    `https://api.waqi.info/feed/${feed}/?token=${encodeURIComponent(token)}`,
  );
  // A readable error still proves access: only a blocked request fails this check.
  if (body.status !== "ok") return `readable, but WAQI answered: ${body.status} (${body.data})`;
  const pm25 = body.data.iaqi?.pm25?.v ?? "missing";
  return `${body.data.city?.name ?? "no name"}, PM2.5 AQI ${pm25}, measured ${body.data.time?.iso ?? "unknown"}`;
}

function describeError(error) {
  if (error instanceof TypeError) {
    return "no readable answer: blocked by the browser (CORS), offline, or unexpected data";
  }
  if (error.name === "TimeoutError") return "timed out";
  return error.message;
}

async function runCheck(name, check) {
  const item = document.createElement("li");
  item.textContent = `${name}: waiting`;
  results.append(item);
  const startedAt = performance.now();
  const seconds = () => `${((performance.now() - startedAt) / 1000).toFixed(1)} s`;
  try {
    const { value, detail } = await check();
    item.textContent = `PASS ${name}: ${detail} (${seconds()})`;
    return { passed: true, value };
  } catch (error) {
    item.textContent = `FAIL ${name}: ${describeError(error)} (${seconds()})`;
    return { passed: false };
  }
}

const detailOnly = (check) => async () => ({ detail: await check() });

async function runChecks() {
  const token = tokenInput.value.trim();
  if (token === "") {
    summary.textContent = "Enter your WAQI token first.";
    return;
  }

  results.replaceChildren();
  runButton.disabled = true;
  summary.textContent = "Running.";

  const location = await runCheck("Location", async () => {
    const { coords } = await getPosition();
    const place = {
      latitude: roundCoordinate(coords.latitude),
      longitude: roundCoordinate(coords.longitude),
    };
    return { value: place, detail: "received" };
  });

  const stationChecks = STATION_IDS.map((id) =>
    runCheck(`Station ${id}`, detailOnly(() => checkStation(id, token))),
  );
  const placeChecks = location.passed
    ? [
        runCheck("Weather", detailOnly(() => checkWeather(location.value))),
        runCheck("Air forecast", detailOnly(() => checkAirForecast(location.value))),
        runCheck(
          "Nearest station",
          detailOnly(() =>
            checkStation(`geo:${location.value.latitude};${location.value.longitude}`, token),
          ),
        ),
      ]
    : [];

  const outcomes = await Promise.all([...stationChecks, ...placeChecks]);
  const allPassed = location.passed && outcomes.every(({ passed }) => passed);
  summary.textContent = allPassed
    ? "All checks passed. Read the station lines too: they should show real readings."
    : "Some checks failed.";
  runButton.disabled = false;
}

runButton.addEventListener("click", runChecks);
