import { accuracyView } from "./accuracy-view.js";
import { accuracySummary } from "./core/accuracy.js";
import { limitsFor, limitsWith } from "./core/limits.js";
import { el, icon } from "./dom.js";
import { formatNumber, stationCredits } from "./format.js";
import { renderNav } from "./nav.js";
import { formFromSettings, limitWarning, rangeWarning, readForm } from "./settings-form.js";
import { createStorage } from "./storage.js";

const HOURS = Array.from({ length: 25 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);
const PROFILES = [
  { value: "sensitive", name: "Sensitive" },
  { value: "standard", name: "Standard" },
];

const storage = createStorage();
const main = document.querySelector("main");
const form = formFromSettings(storage.loadSettings());

const set = (name) => (event) => {
  form[name] = event.target.value;
  updateNotes();
};

function field({ id, label, help, control }) {
  return el(
    "div",
    { class: "field" },
    el("label", { for: id, class: "type-body" }, label),
    control,
    help && el("p", { id: `${id}-help`, class: "type-label muted" }, help),
  );
}

function textInput({ id, name, label, help = null, errorId = null, ...attributes }) {
  const describedBy = [help && `${id}-help`, errorId].filter(Boolean).join(" ") || null;
  const control = el("input", {
    id,
    class: "input type-body",
    type: "text",
    autocomplete: "off",
    autocapitalize: "off",
    spellcheck: "false",
    "aria-describedby": describedBy,
    ...attributes,
    value: form[name],
    on: { input: set(name) },
  });
  return field({ id, label, help, control });
}

const note = (id) => el("p", { id, class: "note type-label", role: "status" });

function showNote(id, text, kind) {
  const target = document.getElementById(id);
  target.className = `note type-label${text ? ` text-${kind}` : ""}`;
  target.replaceChildren(...(text ? [icon("alert"), el("span", {}, text)] : []));
}

function section(id, title, ...children) {
  return el(
    "section",
    { id, class: "settings-section", "aria-labelledby": `${id}-title` },
    el("h2", { id: `${id}-title`, class: "type-title" }, title),
    ...children,
  );
}

function hourSelect(index, edge, label) {
  const id = `range-${index}-${edge}`;
  const select = el(
    "select",
    {
      id,
      class: "input type-body",
      on: {
        change: (event) => {
          form.ranges = form.ranges.map((range, position) =>
            position === index ? { ...range, [edge]: event.target.value } : range,
          );
          updateNotes();
        },
      },
    },
    ...["", ...HOURS].map((hour) => el("option", { value: hour }, hour || "None")),
  );
  select.value = form.ranges[index][edge];
  return field({ id, label, help: null, control: select });
}

const rangeFields = (index, name) =>
  el(
    "div",
    { class: "pair" },
    hourSelect(index, "start", `${name} from`),
    hourSelect(index, "end", `${name} to`),
  );

const profileChoice = ({ value, name }) =>
  el(
    "label",
    { class: "segment type-body" },
    el("input", {
      type: "radio",
      name: "profile",
      value,
      checked: form.profile === value,
      on: { change: set("profile") },
    }),
    el("span", { class: "segment-name" }, name),
  );

function tokenField() {
  const input = textInput({
    id: "token",
    name: "token",
    label: "WAQI token",
    type: "password",
    help: "Stored only in this browser, and sent only to WAQI.",
  });
  const toggle = el(
    "button",
    {
      type: "button",
      class: "button-text type-label",
      "aria-controls": "token",
      on: {
        click: () => {
          const control = document.getElementById("token");
          const reveal = control.type === "password";
          control.type = reveal ? "text" : "password";
          toggle.textContent = reveal ? "Hide token" : "Show token";
        },
      },
    },
    "Show token",
  );
  return el("div", {}, input, toggle);
}

function setStations(ids) {
  form.stationIds = ids;
  updateNotes();
}

function stationRow(id, index) {
  const change = (ids) => {
    setStations(ids);
    drawStations();
  };
  const swapped = () =>
    form.stationIds.map((current, position, ids) => {
      if (position === index - 1) return ids[index];
      return position === index ? ids[index - 1] : current;
    });
  const label = `Station ${index + 1}`;
  return el(
    "li",
    { class: "station" },
    el("input", {
      class: "input type-body",
      type: "text",
      autocomplete: "off",
      spellcheck: "false",
      "aria-label": `${label} ID`,
      value: id,
      on: {
        input: (event) => {
          setStations(
            form.stationIds.map((current, position) =>
              position === index ? event.target.value : current,
            ),
          );
        },
      },
    }),
    index > 0 &&
      el(
        "button",
        {
          type: "button",
          class: "button-text type-label",
          "aria-label": `Move ${label} up`,
          on: { click: () => change(swapped()) },
        },
        "Up",
      ),
    el(
      "button",
      {
        type: "button",
        class: "button-text type-label",
        "aria-label": `Remove ${label}`,
        on: { click: () => change(form.stationIds.filter((_, position) => position !== index)) },
      },
      "Remove",
    ),
  );
}

function drawStations() {
  document.getElementById("stations").replaceChildren(...form.stationIds.map(stationRow));
}

const addStation = () => {
  setStations([...form.stationIds, ""]);
  drawStations();
  document.querySelector("#stations li:last-child input").focus();
};

function updateNotes() {
  const { pm25 } = limitsFor(form.profile);
  document.getElementById("caution").placeholder = formatNumber(pm25.caution);
  document.getElementById("skip").placeholder = formatNumber(pm25.skip);
  showNote("limits-warning", limitWarning(form), "caution");
  showNote("range-warning", rangeWarning(form), "caution");
  showNote("save-status", null);
}

function drawAccuracy() {
  const { comparisons } = storage.loadAccuracyLog();
  const { pm25 } = limitsWith(storage.loadSettings());
  const { progress, rows, conclusion } = accuracyView(accuracySummary(comparisons, pm25));
  document
    .getElementById("accuracy-results")
    .replaceChildren(
      el("p", { class: "type-body" }, progress),
      el(
        "dl",
        { class: "results" },
        ...rows.map(({ name, value }) =>
          el(
            "div",
            { class: "row" },
            el("dt", { class: "row-name type-body" }, name),
            el("dd", { class: "row-value type-value" }, value),
          ),
        ),
      ),
      el("p", { class: "type-label muted" }, conclusion),
    );
}

const ERROR_NOTES = {
  allowedRanges: { note: "range-error", control: "range-0-start" },
  runMinutes: { note: "run-error", control: "run-minutes" },
  pm25Limits: { note: "limits-error", control: "caution" },
  manualPlace: { note: "place-error", control: "place-name" },
};

function save(event) {
  event.preventDefault();
  const { settings, errors } = readForm(form);
  for (const [name, target] of Object.entries(ERROR_NOTES)) {
    showNote(target.note, errors[name] ?? null, "skip");
  }
  const [firstError] = Object.keys(errors);
  if (firstError) {
    showNote("save-status", "Not saved. Check the marked fields.", "skip");
    document.getElementById(ERROR_NOTES[firstError].control).focus();
    return;
  }
  const saved = storage.saveSettings(settings);
  // Results are judged with the saved limits.
  drawAccuracy();
  if (saved) showNote("save-status", "Saved. The Now screen will refresh.", "go");
  else showNote("save-status", "Not saved. This browser blocks storage.", "skip");
}

main.replaceChildren(
  el("h1", { class: "type-headline" }, "Settings"),
  el(
    "form",
    { class: "settings", novalidate: true, on: { submit: save } },
    section(
      "times",
      "Running times",
      rangeFields(0, "First range"),
      rangeFields(1, "Second range"),
      note("range-error"),
      textInput({
        id: "run-minutes",
        name: "runMinutes",
        label: "Run length, minutes",
        inputmode: "numeric",
        errorId: "run-error",
      }),
      note("run-error"),
      note("range-warning"),
    ),
    section(
      "profile",
      "Profile",
      el(
        "div",
        { class: "segments", role: "radiogroup", "aria-labelledby": "profile-title" },
        ...PROFILES.map(profileChoice),
      ),
      el("p", { class: "type-label muted" }, "Sensitive uses stricter air limits."),
    ),
    section(
      "limits",
      "PM2.5 limits",
      el(
        "div",
        { class: "pair" },
        textInput({
          id: "caution",
          name: "caution",
          label: "Caution from, µg/m³",
          inputmode: "decimal",
          errorId: "limits-error",
        }),
        textInput({
          id: "skip",
          name: "skip",
          label: "Skip from, µg/m³",
          inputmode: "decimal",
          errorId: "limits-error",
        }),
      ),
      el("p", { class: "type-label muted" }, "Leave empty to use the profile's limits."),
      note("limits-error"),
      note("limits-warning"),
    ),
    section(
      "station",
      "Air station",
      tokenField(),
      el("h3", { class: "type-body" }, "Preferred stations, in order"),
      el("ol", { id: "stations", class: "stations" }),
      el(
        "button",
        { type: "button", class: "button-text type-label", on: { click: addStation } },
        "Add station",
      ),
      el(
        "p",
        { class: "type-label muted" },
        "A521365 is Menteng. The first one within 10 km with a recent reading is used.",
      ),
    ),
    section(
      "place",
      "Manual place",
      el("p", { class: "type-label muted" }, "Used when location is denied."),
      textInput({ id: "place-name", name: "placeName", label: "Name", errorId: "place-error" }),
      el(
        "div",
        { class: "pair" },
        textInput({
          id: "latitude",
          name: "latitude",
          label: "Latitude",
          errorId: "place-error",
        }),
        textInput({
          id: "longitude",
          name: "longitude",
          label: "Longitude",
          errorId: "place-error",
        }),
      ),
      note("place-error"),
    ),
    el(
      "div",
      { class: "field" },
      el("button", { type: "submit", class: "button-primary type-title" }, "Save"),
      note("save-status"),
    ),
  ),
  section("accuracy", "Forecast accuracy", el("div", { id: "accuracy-results", class: "field" })),
  el("p", {}, el("a", { href: "widget-preview.html", class: "type-body" }, "Widget preview")),
  el(
    "p",
    { class: "type-label muted" },
    `Forecasts: Open-Meteo and CAMS. Station readings: ${stationCredits(storage.loadSnapshot()?.now.station)}. LapCast compares conditions with limits. It is not medical advice.`,
  ),
);
renderNav("Settings");
drawStations();
updateNotes();
drawAccuracy();
// The page is drawn by script, so a link such as #station has to be followed here.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
