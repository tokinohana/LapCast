import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { plainPanel } from "../src/refresher.js";

const fakeElement = () => ({
  children: [],
  setAttribute() {},
  addEventListener() {},
  append(...children) {
    this.children.push(...children);
  },
});

beforeEach(() => {
  globalThis.document = { createElement: fakeElement };
});
afterEach(() => {
  delete globalThis.document;
});

test("a panel without a detail shows its title only", () => {
  for (const detail of [null, undefined]) {
    const { children } = plainPanel("No conditions yet", detail);
    assert.equal(children.length, 1);
    assert.deepEqual(children[0].children, ["No conditions yet"]);
  }
});
