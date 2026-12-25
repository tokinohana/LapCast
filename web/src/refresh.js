import { logRefresh } from "./core/accuracy.js";
import { buildSnapshot } from "./core/snapshot.js";
import { findPlace } from "./location.js";
import { fetchResponses } from "./network.js";

export async function refresh({ storage, geolocation, fetch, clock = Date.now, timeoutMs }) {
  const settings = storage.loadSettings();
  const previous = storage.loadSnapshot();

  const place = await findPlace({
    geolocation,
    manualPlace: settings.manualPlace,
    lastPlace: previous?.place ?? null,
  });
  if (place === null) return { status: "needsPlace", snapshot: previous };

  const { token, stationIds } = settings;
  const responses = await fetchResponses({ place, token, stationIds, fetch, timeoutMs });
  const snapshot = buildSnapshot({ nowMs: clock(), place, responses, settings });
  if (snapshot === null) return { status: "failed", snapshot: previous };

  storage.saveSnapshot(snapshot);
  storage.saveAccuracyLog(logRefresh(storage.loadAccuracyLog(), snapshot));
  return { status: "updated", snapshot };
}
