import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const TOLERANCE = 0.05;

const vectors = JSON.parse(
  readFileSync(new URL("../../test-vectors.json", import.meta.url), "utf8"),
);

export function loadVectors(group) {
  const cases = vectors[group];
  // Without this, an empty or renamed group would run no tests and look like a pass.
  assert.ok(Array.isArray(cases) && cases.length > 0, `test-vectors.json has no "${group}" cases`);
  return cases;
}

export function assertClose(actual, expected) {
  assert.equal(typeof actual, "number");
  assert.ok(
    Math.abs(actual - expected) <= TOLERANCE,
    `expected ${expected} within ${TOLERANCE}, got ${actual}`,
  );
}
