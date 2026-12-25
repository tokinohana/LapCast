import { el, factorIcon, verdictClass, verdictIcon } from "./dom.js";
import { renderNav } from "./nav.js";
import { nowView } from "./now-view.js";
import { createRefresher, plainPanel } from "./refresher.js";
import { WORDS } from "./words.js";

const main = document.querySelector("main");
const refresher = createRefresher(render);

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
      "a",
      { class: "next", href: "calendar.html" },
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
  const snapshot = refresher.loadSnapshot();
  const settings = refresher.loadSettings();
  const view = snapshot && nowView({ snapshot, settings, nowMs: Date.now() });
  const focused = main.contains(document.activeElement) ? document.activeElement : null;
  const focusTarget = [".button-primary", ".next"].find((selector) => focused?.matches(selector));

  const left = [
    topPanel(view),
    refresher.button(),
    refresher.statusLine(),
    tokenHint(settings),
    issueLine(view),
  ];
  const right = view === null ? [] : [runSection(view), nextSection(view)];
  main.replaceChildren(
    el("div", { class: "column" }, ...left),
    el("div", { class: "column" }, ...right),
  );
  // Redrawing replaces the controls, which would drop keyboard focus.
  if (focusTarget) main.querySelector(focusTarget)?.focus();
}

renderNav("Now");
refresher.start();
