import { isFresh } from "./core/status.js";
import { el, factorIcon, icon, verdictClass, verdictIcon } from "./dom.js";
import { renderNav } from "./nav.js";
import { nowView } from "./now-view.js";
import { refresh } from "./refresh.js";
import { createStorage } from "./storage.js";
import { WORDS } from "./words.js";

const EXPIRY_CHECK_MS = 15_000;

const storage = createStorage();
const main = document.querySelector("main");
let refreshing = false;
let lastStatus = null;

function plainPanel(title, detail) {
  return el(
    "section",
    { class: "panel panel-plain", "aria-label": "Verdict" },
    el("h1", { class: "type-headline" }, title),
    detail && el("p", { class: "type-label muted" }, detail),
  );
}

function verdictPanel({ verdict, startBy, reason, station, place, updated }) {
  return el(
    "section",
    { class: `panel solid-${verdictClass(verdict)}`, "aria-label": "Verdict" },
    verdictIcon(verdict),
    el("h1", { class: "type-verdict" }, WORDS.now[verdict]),
    startBy && el("p", { class: "type-headline" }, startBy),
    el("p", { class: "type-body" }, reason),
    el("p", { class: "type-label" }, station),
    place && el("p", { class: "type-label" }, place),
    el("p", { class: "type-label" }, updated),
  );
}

function topPanel(view) {
  if (view === null) return plainPanel("No conditions yet", null);
  return view.isExpired ? plainPanel("Expired, refresh", view.updated) : verdictPanel(view);
}

const refreshButton = () =>
  el(
    "button",
    {
      type: "button",
      class: `button-primary type-title${refreshing ? " is-refreshing" : ""}`,
      "aria-disabled": refreshing ? "true" : null,
      on: { click: runRefresh },
    },
    icon("refresh"),
    refreshing ? "Refreshing" : "Refresh",
  );

const alertLine = (...content) =>
  el("p", { class: "alert type-label", role: "alert" }, icon("alert"), el("span", {}, ...content));

function statusLine() {
  if (refreshing || lastStatus === null || lastStatus === "updated") return null;
  if (lastStatus === "failed") return alertLine("Refresh failed");
  return alertLine(
    "Your location is not available. ",
    el("a", { href: "settings.html#place" }, "Enter a place in Settings"),
    ".",
  );
}

const tokenHint = (settings) =>
  settings.token === ""
    ? el(
        "p",
        { class: "type-label muted" },
        "Without a WAQI token, PM2.5 is only an estimate and the verdict is never GO. ",
        el("a", { href: "settings.html#station" }, "Add a token"),
        ".",
      )
    : null;

const issueLine = (view) =>
  view?.stationIssue ? el("p", { class: "type-label muted" }, view.stationIssue) : null;

const factorRow = ({ factor, name, source, value, verdict, isReason }) =>
  el(
    "li",
    { class: `row${isReason ? " row-reason" : ""}` },
    factorIcon(factor),
    el(
      "div",
      { class: "row-name" },
      el("span", { class: "type-body" }, name),
      el("span", { class: "type-label muted" }, source),
    ),
    el("span", { class: "row-value type-value" }, value),
    verdict &&
      el(
        "span",
        { class: `row-verdict type-label text-${verdictClass(verdict)}` },
        verdictIcon(verdict),
        WORDS.now[verdict],
      ),
  );

const runSection = ({ runTitle, rows }) =>
  rows.length === 0
    ? null
    : el(
        "section",
        {},
        el("h2", { class: "type-title" }, runTitle),
        el("ul", { class: "rows" }, ...rows.map(factorRow)),
      );

const nextSection = ({ next }) =>
  el(
    "section",
    {},
    el("h2", { class: "type-title" }, "Next good window"),
    el(
      "div",
      { class: "next" },
      el(
        "div",
        { class: "row-name" },
        el("span", { class: "type-value" }, next.text),
        next.confidence && el("span", { class: "type-label muted" }, next.confidence),
      ),
      next.verdict &&
        el(
          "span",
          { class: `tag type-label tint-${verdictClass(next.verdict)}` },
          verdictIcon(next.verdict),
          WORDS.forecast[next.verdict],
        ),
    ),
  );

function render() {
  const snapshot = storage.loadSnapshot() ?? memorySnapshot;
  const settings = storage.loadSettings();
  const view = snapshot && nowView({ snapshot, settings, nowMs: Date.now() });
  const hadFocus = document.activeElement?.classList.contains("button-primary");

  const left = [
    topPanel(view),
    refreshButton(),
    statusLine(),
    tokenHint(settings),
    issueLine(view),
  ];
  const right = view === null ? [] : [runSection(view), nextSection(view)];
  main.replaceChildren(
    el("div", { class: "column" }, ...left),
    el("div", { class: "column" }, ...right),
  );
  // Redrawing replaces the button, which would drop keyboard focus.
  if (hadFocus) main.querySelector(".button-primary").focus();
}

// Used when the browser blocks storage, so a refresh still shows its result.
let memorySnapshot = null;

async function runRefresh() {
  if (refreshing) return;
  refreshing = true;
  render();
  try {
    const { status, snapshot } = await refresh({ storage, geolocation: navigator.geolocation });
    lastStatus = status;
    memorySnapshot = snapshot ?? memorySnapshot;
  } catch {
    lastStatus = "failed";
  } finally {
    refreshing = false;
    render();
  }
}

function refreshUnlessFresh() {
  const snapshot = storage.loadSnapshot() ?? memorySnapshot;
  const fresh = snapshot !== null && isFresh(snapshot, storage.loadSettings(), Date.now());
  render();
  if (!fresh || storage.isRefreshDue()) runRefresh();
}

renderNav("Now");
refreshUnlessFresh();
setInterval(() => {
  if (!refreshing) render();
}, EXPIRY_CHECK_MS);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") refreshUnlessFresh();
});
window.addEventListener("pageshow", ({ persisted }) => {
  if (persisted) refreshUnlessFresh();
});
