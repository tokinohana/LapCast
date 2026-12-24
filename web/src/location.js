const PERMISSION_DENIED = 1;
const TIMEOUT_MS = 5_000;
// With no saved place there is nothing to fall back on, so the first run waits longer.
// The first fix on the Redmi took 6.7 s.
const FIRST_RUN_TIMEOUT_MS = 10_000;
const MAX_POSITION_AGE_MS = 10 * 60_000;

export const CURRENT_LOCATION = "Current location";
const LAST_LOCATION = "Last known location";

const asLastKnown = (place) =>
  place.name === CURRENT_LOCATION ? { ...place, name: LAST_LOCATION } : place;

const round = (degrees) => Math.round(degrees * 100) / 100;

const requestPosition = (geolocation, timeout) =>
  new Promise((resolve, reject) => {
    geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      maximumAge: MAX_POSITION_AGE_MS,
      timeout,
    });
  });

// Returns null when the user has to enter a manual place.
export async function findPlace({ geolocation, manualPlace, lastPlace }) {
  if (!geolocation) return manualPlace;
  try {
    const timeout = lastPlace ? TIMEOUT_MS : FIRST_RUN_TIMEOUT_MS;
    const { coords } = await requestPosition(geolocation, timeout);
    return {
      name: CURRENT_LOCATION,
      latitude: round(coords.latitude),
      longitude: round(coords.longitude),
    };
  } catch (error) {
    if (error.code === PERMISSION_DENIED) return manualPlace;
    return lastPlace ? asLastKnown(lastPlace) : manualPlace;
  }
}
