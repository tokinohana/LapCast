import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const web = new URL("../", import.meta.url);
const ORIGIN = "https://lapcast.example";
const source = readFileSync(new URL("sw.js", web), "utf8");
const NOT_SAVED = /^(test\/|\.|vercel\.json$|sw\.js$|index\.html$)/;

const absolute = (path) => new URL(path, `${ORIGIN}/`).href;
const urlOf = (request) => absolute(typeof request === "string" ? request : request.url);

function startWorker(network) {
  const listeners = {};
  const files = new Map();
  const cache = {
    addAll: async (requests) => {
      for (const request of requests) files.set(urlOf(request), await network(urlOf(request)));
    },
    put: async (request, response) => files.set(urlOf(request), response),
    match: async (request) => files.get(urlOf(request)),
  };
  class Request {
    constructor(url) {
      this.url = absolute(url);
    }
  }
  vm.runInNewContext(source, {
    self: {
      location: { origin: ORIGIN },
      addEventListener: (type, listener) => {
        listeners[type] = listener;
      },
      skipWaiting: () => {},
      clients: { claim: () => {} },
    },
    caches: { open: async () => cache, keys: async () => [], delete: async () => true },
    fetch: async (request) => network(urlOf(request)),
    AbortSignal,
    Request,
    URL,
  });
  const install = async () => {
    let done;
    listeners.install({
      waitUntil: (promise) => {
        done = promise;
      },
    });
    await done;
  };
  const get = (url, method = "GET") => {
    let answer = null;
    listeners.fetch({
      request: { url: absolute(url), method },
      respondWith: (promise) => {
        answer = promise;
      },
    });
    return answer;
  };
  return { files, get, install };
}

const page = (body, ok = true) => ({ ok, body, clone: () => page(body, ok) });

test("every app file is saved for offline use, and nothing else", async () => {
  const { files, install } = startWorker(async () => page("file"));
  await install();
  const expected = readdirSync(web, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      `${entry.parentPath}/${entry.name}`.slice(web.pathname.length).replace(/^\//, ""),
    )
    .filter((path) => !NOT_SAVED.test(path));
  assert.deepEqual([...files.keys()].sort(), ["", ...expected].map(absolute).sort());
});

test("online, a new version replaces the saved one", async () => {
  let version = "old";
  const { files, get, install } = startWorker(async () => page(version));
  await install();
  version = "new";
  assert.equal((await get("calendar.html")).body, "new");
  assert.equal(files.get(absolute("calendar.html")).body, "new");
});

test("offline or with a broken server, the saved version opens", async () => {
  let network = async () => page("saved");
  const { get, install } = startWorker((url) => network(url));
  await install();
  network = async () => {
    throw new TypeError("Failed to fetch");
  };
  assert.equal((await get("./")).body, "saved");
  network = async () => page("server error", false);
  assert.equal((await get("./")).body, "saved");
});

test("API requests are never handled or saved", () => {
  const { files, get } = startWorker(async () => page("data"));
  assert.equal(get("https://api.waqi.info/feed/A1/?token=made-up"), null);
  assert.equal(get("https://api.open-meteo.com/v1/forecast"), null);
  assert.equal(get("./", "POST"), null);
  assert.equal(files.size, 0);
});

test("one stalled request is enough: the next files come from the saved copy at once", async () => {
  let network = async () => page("saved");
  let calls = 0;
  const { get, install } = startWorker((url) => network(url));
  await install();
  network = async () => {
    calls += 1;
    throw new DOMException("Too slow", "TimeoutError");
  };
  assert.equal((await get("./")).body, "saved");
  assert.equal((await get("src/now-page.js")).body, "saved");
  assert.equal((await get("src/dom.js")).body, "saved");
  assert.equal(calls, 1);
});
