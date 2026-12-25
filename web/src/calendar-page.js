import { calendarView, hourDetails } from "./calendar-view.js";
import { el, factorIcon, icon, verdictClass, verdictIcon } from "./dom.js";
import { stationCredits } from "./format.js";
import { renderNav } from "./nav.js";
import { createRefresher, plainPanel } from "./refresher.js";
import { WORDS } from "./words.js";

const main = document.querySelector("main");
const refresher = createRefresher(render);
const details = el("dialog", { class: "sheet", "aria-labelledby": "details-title" });

let showAll = false;
let openStart = null;
let drawn = null;

const forecastWord = (verdict) => WORDS.forecast[verdict];

function confidenceRow(days) {
  const labels = [...new Set(days.map(({ confidence }) => confidence))];
  return el(
    "tr",
    {},
    el("td", {}),
    ...labels.map((label) =>
      el(
        "th",
        {
          class: "confidence type-label muted",
          scope: "colgroup",
          colspan: days.filter(({ confidence }) => confidence === label).length,
        },
        label,
      ),
    ),
  );
}

function hourCell({ start, verdict, isBest }) {
  if (verdict === null) return el("td", {}, el("span", { class: "cell type-cell muted" }, "Past"));
  return el(
    "td",
    {},
    el(
      "button",
      {
        type: "button",
        class: `cell type-cell tint-${verdictClass(verdict)}${isBest ? " cell-best" : ""}`,
        "data-start": start,
        "aria-haspopup": "dialog",
        on: { click: () => openDetails(start) },
      },
      verdictIcon(verdict),
      el("span", {}, forecastWord(verdict)),
      isBest && el("span", { class: "visually-hidden" }, ", best window of the day"),
    ),
  );
}

const hourRow = ({ label, hasGapBefore, cells }) =>
  el(
    "tr",
    { class: hasGapBefore ? "gap-before" : null },
    el("th", { class: "type-cell muted", scope: "row" }, label),
    ...cells.map(hourCell),
  );

const grid = ({ days, rows }) =>
  el(
    "div",
    { class: "grid-scroll" },
    el(
      "table",
      { class: "grid", "aria-labelledby": "calendar-title" },
      el(
        "thead",
        {},
        confidenceRow(days),
        el(
          "tr",
          {},
          el("td", {}),
          ...days.map(({ label }) => el("th", { class: "type-cell", scope: "col" }, label)),
        ),
      ),
      el("tbody", {}, ...rows.map(hourRow)),
      el(
        "tfoot",
        {},
        el(
          "tr",
          {},
          el("th", { class: "type-cell muted", scope: "row" }, "Best"),
          ...days.map(({ best }) => el("td", { class: "type-cell" }, best)),
        ),
      ),
    ),
  );

const toggle = () =>
  el(
    "button",
    {
      type: "button",
      class: "button-text type-title",
      "aria-expanded": String(showAll),
      on: {
        click: () => {
          showAll = !showAll;
          render();
        },
      },
    },
    showAll ? "Show running hours only" : "Show all hours",
  );

const detailRow = ({ factor, name, source, value, verdict, isReason }) =>
  el(
    "li",
    { class: `row${isReason ? " row-reason" : ""}` },
    factorIcon(factor),
    el(
      "div",
      { class: "row-name" },
      el("span", { class: "type-body" }, name),
      source && el("span", { class: "type-label muted" }, source),
    ),
    el("span", { class: "row-value type-value" }, value),
    el(
      "span",
      { class: `row-verdict type-label text-${verdictClass(verdict)}` },
      verdictIcon(verdict),
      forecastWord(verdict),
    ),
  );

function openDetails(start) {
  const { title, verdict, confidence, rows } = hourDetails(refresher.loadSnapshot(), start);
  openStart = start;
  details.replaceChildren(
    el(
      "div",
      { class: "sheet-content" },
      el(
        "div",
        { class: "sheet-header" },
        el("h2", { id: "details-title", class: "type-title" }, title),
        el(
          "button",
          {
            type: "button",
            class: "button-icon",
            "aria-label": "Close",
            on: { click: () => details.close() },
          },
          icon("close"),
        ),
      ),
      el(
        "div",
        { class: "sheet-summary" },
        el(
          "span",
          { class: `tag type-label tint-${verdictClass(verdict)}` },
          verdictIcon(verdict),
          forecastWord(verdict),
        ),
        el("span", { class: "type-label muted" }, confidence),
      ),
      el("ul", { class: "rows" }, ...rows.map(detailRow)),
    ),
  );
  details.showModal();
}

const leftOutNote = () =>
  el(
    "p",
    { class: "type-label" },
    "Without PM2.5: its forecast was not right more often than yesterday's reading. ",
    el("a", { href: "settings.html#accuracy" }, "See the results"),
    ".",
  );

function content(view) {
  if (view === null || view.isExpired) {
    const title = view === null ? "No conditions yet" : "Expired, refresh";
    return [plainPanel(title, view?.updated), refresher.button(), refresher.statusLine()];
  }
  return [
    el(
      "div",
      { class: "calendar-header" },
      el("h1", { id: "calendar-title", class: "type-headline" }, "Best times to run"),
      toggle(),
    ),
    refresher.statusLine(),
    view.leavesOutPm25 ? leftOutNote() : null,
    grid(view),
    el(
      "div",
      { class: "type-label muted" },
      el("p", {}, "Outlined: best window of the day"),
      el("p", {}, view.updated),
      el("p", {}, `Forecast: Open-Meteo and CAMS. Station: ${stationCredits(view.station)}.`),
    ),
  ];
}

function render() {
  // The sheet covers the page and describes one of its cells, so the page waits for it.
  if (details.open) return;
  const snapshot = refresher.loadSnapshot();
  const settings = refresher.loadSettings();
  const view = snapshot && calendarView({ snapshot, settings, nowMs: Date.now(), showAll });
  const parts = content(view).filter((part) => part !== null);

  const markup = parts.map((part) => part.outerHTML).join("");
  if (markup === drawn) return;
  drawn = markup;

  const { activeElement } = document;
  const hadFocus = main.contains(activeElement);
  const start = activeElement?.dataset?.start;
  const isToggle = activeElement?.hasAttribute("aria-expanded");
  const scrollTop = main.querySelector(".grid-scroll")?.scrollTop ?? 0;

  main.replaceChildren(...parts);
  const scroller = main.querySelector(".grid-scroll");
  if (scroller) scroller.scrollTop = scrollTop;
  if (!hadFocus) return;
  if (start) focusCell(start);
  else main.querySelector(isToggle ? "[aria-expanded]" : ".button-primary")?.focus();
}

const focusCell = (start) => main.querySelector(`[data-start="${start}"]`)?.focus();

details.addEventListener("click", ({ target }) => {
  if (target === details) details.close();
});
details.addEventListener("close", () => {
  render();
  focusCell(openStart);
});

document.body.append(details);
renderNav("Calendar");
refresher.start();
