import { el, icon, verdictClass, verdictIcon } from "./dom.js";
import { WORDS } from "./words.js";

const WIDE_FACTORS = ["pm25", "apparentTemp", "rainMm"];

const verdictLine = (verdict, size) =>
  el(
    "div",
    { class: `widget-title widget-title-${size}` },
    verdictIcon(verdict),
    el("span", { class: `type-widget-verdict-${size}` }, WORDS.now[verdict]),
  );

const mainColumn = ({ verdict, startBy, shortReason }, size) =>
  el(
    "div",
    { class: "widget-column" },
    verdictLine(verdict, size),
    startBy && el("span", { class: "type-value" }, startBy),
    el("span", { class: "type-label" }, shortReason),
  );

const valueLines = ({ rows }) =>
  el(
    "div",
    { class: "widget-column widget-values type-label" },
    ...WIDE_FACTORS.map((name) => rows.find(({ factor }) => factor === name))
      .filter(Boolean)
      .map(({ value }) => el("span", {}, value)),
  );

const refreshButton = () => el("div", { class: "widget-refresh" }, icon("refresh"));

const detailLines = ({ next, station, updated }) =>
  el(
    "div",
    { class: "widget-column type-cell" },
    el("span", {}, `Next: ${next.shortText}`),
    el("span", {}, station),
    el("span", {}, updated),
  );

const wideContent = (view) => [
  el("div", { class: "widget-side" }, mainColumn(view, "wide"), detailLines(view)),
  el("div", { class: "widget-side widget-side-end" }, refreshButton(), valueLines(view)),
];

export function widget(view, size) {
  const content = size === "wide" ? wideContent(view) : [mainColumn(view, size)];
  return el(
    "div",
    { class: `widget widget-${size} solid-${verdictClass(view.verdict)}` },
    ...content,
  );
}
