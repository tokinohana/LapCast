import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const { colors, words } = JSON.parse(
  readFileSync(new URL("../../design/tokens.json", import.meta.url), "utf8"),
);
const MIN_CONTRAST = 4.5;

function luminance(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

const VERDICTS = ["go", "caution", "skip", "no-data"];
const PAIRS = [
  ["on-action", "action"],
  ...["on-surface", "on-surface-muted", "action", ...VERDICTS.map((v) => `on-${v}-tint`)].flatMap(
    (text) => [
      [text, "background"],
      [text, "surface"],
    ],
  ),
  ...VERDICTS.flatMap((v) => [
    [`on-${v}`, v],
    [`on-${v}-tint`, `${v}-tint`],
  ]),
];

for (const [theme, palette] of Object.entries(colors)) {
  test(`${theme} text is readable on every background it is used on`, () => {
    for (const [text, background] of PAIRS) {
      const ratio = contrast(palette[text], palette[background]);
      assert.ok(ratio >= MIN_CONTRAST, `${text} on ${background}: ${ratio.toFixed(2)}`);
    }
  });
}

test("both themes define the same colours", () => {
  assert.deepEqual(Object.keys(colors.light), Object.keys(colors.dark));
});

test("forecast words never say GO", () => {
  assert.ok(Object.values(words.forecast).every((word) => !/\bgo\b/i.test(word)));
});

const { typography, fonts } = JSON.parse(
  readFileSync(new URL("../../design/tokens.json", import.meta.url), "utf8"),
);
const web = new URL("../", import.meta.url);

test("every text style names a font, and its file is there in that weight and slope", () => {
  for (const [name, { fontFamily, fontStyle, weight }] of Object.entries(typography)) {
    assert.ok(fonts[fontFamily], `${name}: ${fontFamily}`);
    if (fontFamily === "system-ui") continue;
    const match = fonts[fontFamily].files.find(
      (file) => file.style === fontStyle && file.weight === weight,
    );
    assert.ok(match, `${name}: ${fontFamily} ${fontStyle} ${weight}`);
    assert.equal(
      readFileSync(new URL(`fonts/${match.file}`, web)).toString("latin1", 0, 4),
      "wOF2",
    );
  }
});

test("only the verdict, headlines and the brand use the display font, and widgets use the system font", () => {
  const named = (matches) =>
    Object.entries(typography)
      .filter(([, style]) => matches(style))
      .map(([name]) => name);
  assert.deepEqual(
    named(({ fontFamily }) => fontFamily === "Barlow Condensed"),
    ["verdict", "headline", "brand"],
  );
  assert.deepEqual(
    named(({ fontFamily }) => fontFamily === "system-ui"),
    ["widget-verdict-wide", "widget-verdict-small"],
  );
});

test("every page may load the app's own fonts, and no others", () => {
  for (const page of ["index", "calendar", "settings", "widget-preview"]) {
    assert.match(readFileSync(new URL(`${page}.html`, web), "utf8"), /; font-src 'self';/, page);
  }
  assert.doesNotMatch(readFileSync(new URL("src/tokens.css", web), "utf8"), /https?:/);
});
