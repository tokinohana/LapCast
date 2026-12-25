import assert from "node:assert/strict";
import { test } from "node:test";

// Just enough of a page to run settings-page.js in Node.
class FakeElement {
  constructor(tag) {
    Object.assign(this, { tag, attributes: {}, children: [], listeners: {} });
  }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }
  addEventListener(event, listener) {
    this.listeners[event] = listener;
  }
  append(...children) {
    this.children.push(...children);
  }
  replaceChildren(...children) {
    this.children = children;
  }
  focus() {}
  get text() {
    return this.children.map((child) => child.text ?? child).join("");
  }
  all() {
    return [this, ...this.children.flatMap((child) => child.all?.() ?? [])];
  }
  fire(event, value) {
    this.listeners[event]({ target: { value }, preventDefault() {} });
  }
}

const SNAPSHOT = {
  fetchedAt: "2027-01-10T05:40",
  utcOffsetSeconds: 25_200,
  basis: { runMinutes: 60 },
  now: { verdict: "GO", station: { credits: ["BMKG", "World Air Quality Index Project"] } },
  hours: [],
  windows: [],
};

const saved = new Map([["lapcast.snapshot.v1", JSON.stringify(SNAPSHOT)]]);
const main = new FakeElement("main");
const body = new FakeElement("body");
const find = (matches) => [...main.all(), ...body.all()].find(matches);
const byLabel = (label) => find(({ attributes }) => attributes["aria-label"] === label);
const byText = (text) => find((element) => element.tag === "button" && element.text === text);
const byId = (id) => find(({ attributes }) => attributes.id === id);

const FAKE_GLOBALS = {
  document: {
    body,
    createElement: (tag) => new FakeElement(tag),
    getElementById: byId,
    querySelector: (selector) => (selector === "main" ? main : new FakeElement("other")),
  },
  localStorage: {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  },
  location: { hash: "" },
};
for (const [name, value] of Object.entries(FAKE_GLOBALS)) {
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}
await import("../src/settings-page.js");

const saveStatus = () => byId("save-status").text;

function save() {
  find(({ tag }) => tag === "form").fire("submit");
  assert.match(saveStatus(), /^Saved\./);
}

test("the saved note goes away after any change to the stations", () => {
  const changes = {
    edit: () => byLabel("Station 1 ID").fire("input", "A1"),
    add: () => byText("Add station").fire("click"),
    move: () => byLabel("Move Station 2 up").fire("click"),
    remove: () => byLabel("Remove Station 2").fire("click"),
  };
  for (const [name, change] of Object.entries(changes)) {
    save();
    change();
    assert.equal(saveStatus(), "", name);
  }
});

test("an edited station is the one that is saved", () => {
  byLabel("Station 1 ID").fire("input", "A2");
  save();
  assert.deepEqual(JSON.parse(saved.get("lapcast.settings.v1")).stationIds, ["A2"]);
});

test("the credits name the agency of the station in use", () => {
  assert.match(main.text, /World Air Quality Index Project, BMKG\./);
  assert.doesNotMatch(main.text, /Nafas/);
});

test("the accuracy section says how many comparisons there are", () => {
  assert.match(byId("accuracy").text, /0 of 30/);
});

test("the profiles go from strictest to loosest, and the chosen one is saved", () => {
  const radios = byId("profile")
    .all()
    .filter(({ attributes }) => attributes.type === "radio");
  assert.deepEqual(
    radios.map(({ attributes }) => attributes.value),
    ["sensitive", "standard"],
  );
  radios[0].fire("change", "sensitive");
  save();
  assert.equal(JSON.parse(saved.get("lapcast.settings.v1")).profile, "sensitive");
});
