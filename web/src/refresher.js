import { isFresh } from "./core/status.js";
import { el, icon } from "./dom.js";
import { refresh } from "./refresh.js";
import { createStorage } from "./storage.js";

const REDRAW_MS = 15_000;

// Shared by the pages that show conditions: refreshes on opening, and redraws as time passes.
export function createRefresher(draw) {
  const storage = createStorage();
  let isRefreshing = false;
  let lastStatus = null;
  // Used when the browser blocks storage, so a refresh still shows its result.
  let memorySnapshot = null;

  const loadSnapshot = () => storage.loadSnapshot() ?? memorySnapshot;
  const loadSettings = () => storage.loadSettings();

  async function run() {
    if (isRefreshing) return;
    isRefreshing = true;
    draw();
    try {
      const { status, snapshot } = await refresh({ storage, geolocation: navigator.geolocation });
      lastStatus = status;
      memorySnapshot = snapshot ?? memorySnapshot;
    } catch {
      lastStatus = "failed";
    } finally {
      isRefreshing = false;
      draw();
    }
  }

  function runUnlessFresh() {
    const snapshot = loadSnapshot();
    const fresh = snapshot !== null && isFresh(snapshot, loadSettings(), Date.now());
    draw();
    if (!fresh || storage.isRefreshDue()) run();
  }

  const button = () =>
    el(
      "button",
      {
        type: "button",
        class: `button-primary type-title${isRefreshing ? " is-refreshing" : ""}`,
        "aria-disabled": isRefreshing ? "true" : null,
        on: { click: run },
      },
      icon("refresh"),
      isRefreshing ? "Refreshing" : "Refresh",
    );

  const alertLine = (...content) =>
    el(
      "p",
      { class: "alert type-label", role: "alert" },
      icon("alert"),
      el("span", {}, ...content),
    );

  function statusLine() {
    if (isRefreshing || lastStatus === null || lastStatus === "updated") return null;
    if (lastStatus === "failed") return alertLine("Refresh failed");
    return alertLine(
      "Your location is not available. ",
      el("a", { href: "settings.html#place" }, "Enter a place in Settings"),
      ".",
    );
  }

  function start() {
    runUnlessFresh();
    setInterval(() => {
      if (!isRefreshing) draw();
    }, REDRAW_MS);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") runUnlessFresh();
    });
    window.addEventListener("pageshow", ({ persisted }) => {
      if (persisted) runUnlessFresh();
    });
  }

  return { button, loadSettings, loadSnapshot, start, statusLine };
}

export const plainPanel = (title, detail) =>
  el(
    "section",
    { class: "panel panel-plain", "aria-label": "Verdict" },
    el("h1", { class: "type-headline" }, title),
    detail && el("p", { class: "type-label muted" }, detail),
  );
