import { el, icon } from "./dom.js";
import { renderNav } from "./nav.js";
import { nowView } from "./now-view.js";
import { createStorage } from "./storage.js";
import { widget } from "./widget.js";
import { WIDGET_SAMPLES } from "./widget-samples.js";

const pair = (view) =>
  el("div", { class: "preview-pair" }, widget(view, "wide"), widget(view, "small"));

const preview = (title, theme, views) =>
  el(
    "section",
    { class: `preview ${theme}` },
    el("h2", { class: "type-title" }, title),
    ...views.map(pair),
  );

function currentView() {
  const storage = createStorage();
  const snapshot = storage.loadSnapshot();
  if (snapshot === null) return null;
  const view = nowView({ snapshot, settings: storage.loadSettings(), nowMs: Date.now() });
  return view.isExpired ? null : view;
}

const current = currentView();
document
  .querySelector("main")
  .replaceChildren(
    el("a", { href: "settings.html", class: "back type-label" }, icon("back"), "Settings"),
    el("h1", { class: "type-headline" }, "Widget preview"),
    el(
      "p",
      { class: "type-label muted" },
      "The Android widget at 4x2 and 2x2. The sizes are placeholders until they are measured on the phone.",
    ),
    el(
      "div",
      { class: "previews" },
      current && preview("Your last refresh", "", [current]),
      preview("Light", "theme-light", WIDGET_SAMPLES),
      preview("Dark", "theme-dark", WIDGET_SAMPLES),
    ),
  );
renderNav("Settings");
