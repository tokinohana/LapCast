import { normaliseSettings } from "./core/settings.js";

const SNAPSHOT_KEY = "lapcast.snapshot.v1";
const SETTINGS_KEY = "lapcast.settings.v1";
const REFRESH_DUE_KEY = "lapcast.refresh-due.v1";

const isSnapshot = (value) =>
  typeof value?.fetchedAt === "string" &&
  typeof value.now?.verdict === "string" &&
  typeof value.utcOffsetSeconds === "number" &&
  typeof value.basis?.runMinutes === "number" &&
  Array.isArray(value.hours) &&
  Array.isArray(value.windows);

// Takes a getter, because a browser that blocks storage throws on reading `localStorage` itself.
export function createStorage(getStore = () => globalThis.localStorage) {
  const read = (key) => {
    try {
      return JSON.parse(getStore().getItem(key));
    } catch {
      return null;
    }
  };
  const write = (key, value) => {
    try {
      getStore().setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  };

  return {
    loadSnapshot: () => {
      const saved = read(SNAPSHOT_KEY);
      return isSnapshot(saved) ? saved : null;
    },
    saveSnapshot: (snapshot) => {
      write(REFRESH_DUE_KEY, false);
      return write(SNAPSHOT_KEY, snapshot);
    },
    loadSettings: () => normaliseSettings(read(SETTINGS_KEY)),
    // A new token, station or place only shows after a refresh, however fresh the data is.
    saveSettings: (settings) => {
      write(REFRESH_DUE_KEY, true);
      return write(SETTINGS_KEY, normaliseSettings(settings));
    },
    isRefreshDue: () => read(REFRESH_DUE_KEY) === true,
  };
}
