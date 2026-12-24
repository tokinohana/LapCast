const REQUEST_TIMEOUT_MS = 10_000;
const FORECAST_DAYS = "6";

const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";
const AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const STATION_URL = "https://api.waqi.info/feed";

const roundedForPrivacy = (degrees) => degrees.toFixed(2);

function forecastUrl(base, place, fields) {
  const query = new URLSearchParams({
    latitude: roundedForPrivacy(place.latitude),
    longitude: roundedForPrivacy(place.longitude),
    timezone: "auto",
    forecast_days: FORECAST_DAYS,
    ...fields,
  });
  return `${base}?${query}`;
}

function stationUrls(place, token, stationIds) {
  if (token === "") return [];
  const nearest = `geo:${roundedForPrivacy(place.latitude)};${roundedForPrivacy(place.longitude)}`;
  return [...stationIds.map(encodeURIComponent), nearest].map(
    (feed) => `${STATION_URL}/${feed}/?token=${encodeURIComponent(token)}`,
  );
}

// Failures become null and are not logged: the error or its URL could expose the token.
async function getJsonOrNull(url, fetch, timeoutMs) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export async function fetchResponses({
  place,
  token,
  stationIds,
  fetch = globalThis.fetch,
  timeoutMs = REQUEST_TIMEOUT_MS,
}) {
  const get = (url) => getJsonOrNull(url, fetch, timeoutMs);
  const [weather, air, ...stations] = await Promise.all([
    get(
      forecastUrl(WEATHER_URL, place, {
        hourly:
          "apparent_temperature,precipitation,precipitation_probability,weather_code,wind_gusts_10m,uv_index",
        daily: "sunrise,sunset",
      }),
    ),
    get(forecastUrl(AIR_URL, place, { hourly: "pm2_5,ozone" })),
    ...stationUrls(place, token, stationIds).map(get),
  ]);
  return { weather, air, stations };
}
