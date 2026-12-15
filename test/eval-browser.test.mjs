import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeTree, removeTree, readFile, fakeChromium } from "./helpers.mjs";
import { findChromium, targetUrl, parseNetLog, offlineFailures, screenshot, requestLog, installScreenshotTool } from "../scripts/eval-browser.mjs";

const script = fileURLToPath(new URL("../scripts/eval-browser.mjs", import.meta.url));

const calls = async (dir) => (await readFile(join(dir, "calls.log"), "utf8")).trim().split("\n").map((l) => JSON.parse(l));

test("findChromium prefers EVAL_CHROMIUM, then the newest Playwright headless shell of either layout", async () => {
  const home = await makeTree({
    ".cache/ms-playwright/chromium_headless_shell-1200/chrome-linux/headless_shell": "old",
    ".cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell": "new",
    ".cache/ms-playwright/chromium_headless_shell-1300/empty.txt": "no binary",
    ".cache/ms-playwright/chromium-1400/chrome-linux/chrome": "not a shell",
  });
  try {
    assert.equal(findChromium({ env: { EVAL_CHROMIUM: "/x/chrome" }, home }), "/x/chrome");
    assert.equal(findChromium({ env: {}, home }), join(home, ".cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell"));
    assert.equal(findChromium({ env: {}, home: join(home, "nothing") }), null);
  } finally {
    await removeTree(home);
  }
});

test("targetUrl keeps a URL and turns a path into a file URL", () => {
  assert.equal(targetUrl("http://localhost:3000/"), "http://localhost:3000/");
  assert.equal(targetUrl("file:///tmp/a.html"), "file:///tmp/a.html");
  assert.equal(targetUrl("/tmp/a b.html"), pathToFileURL("/tmp/a b.html").href);
});

test("parseNetLog lists each URL once, also from a log that the browser did not close", () => {
  const log = JSON.stringify({ events: [{ params: { url: "https://a.test/x" } }, { params: { url: "https://a.test/x" } }, { params: {} }, {}] });
  assert.deepEqual(parseNetLog(log), ["https://a.test/x"]);
  assert.deepEqual(parseNetLog('{"events":[{"params":{"url":"http://b.test/"}},{"params":{"url":"data:x"'), ["data:x", "http://b.test/"]);
  assert.deepEqual(parseNetLog(""), []);
  assert.deepEqual(parseNetLog('{"events": 3}'), []);
});

test("offlineFailures fails each scheme that is not local, also a blocked request", () => {
  const urls = ["file:///a.css", "data:image/png;base64,x", "blob:null/1", "about:blank", "chrome://x", "https://fonts.googleapis.com/css", "http://localhost:3000/", "ws://h/"];
  assert.deepEqual(offlineFailures(urls), ["https://fonts.googleapis.com/css", "http://localhost:3000/", "ws://h/"]);
});

test("screenshot renders a file in light or dark mode at the size, and reports a failure", async () => {
  const dir = await makeTree({ "page.html": "<p>x</p>" });
  try {
    const bin = await fakeChromium(dir);
    const out = join(dir, "shot.png");
    let r = screenshot(join(dir, "page.html"), 375, out, { bin });
    assert.deepEqual(r, { ok: true, out });
    assert.equal(await readFile(out, "utf8"), "PNGpreferredColorScheme=1");
    r = screenshot(join(dir, "page.html"), 768, join(dir, "dark.png"), { bin, dark: true, height: 500 });
    assert.equal(r.ok, true);
    assert.equal(await readFile(join(dir, "dark.png"), "utf8"), "PNGpreferredColorScheme=0");
    const [light, dark] = await calls(dir);
    assert.ok(light.includes("--window-size=375,900"));
    assert.ok(dark.includes("--window-size=768,500"));
    assert.equal(light.at(-1), pathToFileURL(join(dir, "page.html")).href);
    assert.ok(light.some((a) => a.startsWith("--user-data-dir=")));
    assert.equal(screenshot(join(dir, "page.html"), 375, join(dir, "x.png"), { bin, env: { ...process.env, FAKE_FAIL: "1" } }).ok, false);
    assert.match(screenshot("a.html", 375, "b.png", { env: {}, home: dir }).error, /no Chromium/);
    assert.match(screenshot("a.html", 0, "b.png", { bin }).error, /width/);
  } finally {
    await removeTree(dir);
  }
});

test("requestLog lists the URLs that a page tried to load, with no real network", async () => {
  const dir = await makeTree({ "a.html": "<p>x</p>" });
  try {
    const bin = await fakeChromium(dir);
    const env = { ...process.env, FAKE_URLS: "https://cdn.test/x.js,file:///a.css" };
    const r = requestLog(join(dir, "a.html"), { bin, env });
    assert.deepEqual(r, { ok: true, loaded: true, urls: ["file:///a.css", "https://cdn.test/x.js"] });
    const [args] = await calls(dir);
    assert.ok(args.some((a) => a.startsWith("--host-resolver-rules=MAP * ~NOTFOUND")));
    assert.ok(args.includes("--dump-dom"));
    assert.deepEqual(requestLog(join(dir, "a.html"), { bin, env: { ...env, FAKE_TRUNCATE: "1" } }).urls, ["file:///a.css", "https://cdn.test/x.js"]);
    assert.deepEqual(requestLog(join(dir, "a.html"), { bin, env: { ...env, FAKE_FAIL: "1" } }), { ok: false, loaded: false, urls: [], error: "the browser stopped with exit code 1" });
    assert.equal(requestLog(join(dir, "a.html"), { env: {}, home: dir }).ok, false);
  } finally {
    await removeTree(dir);
  }
});

test("installScreenshotTool puts a screenshot command outside the repository that needs no repository file", async () => {
  const dir = await makeTree({ "page.html": "<p>x</p>" });
  try {
    const bin = await fakeChromium(dir);
    const tools = join(dir, "tools");
    await mkdir(tools);
    await installScreenshotTool(tools);
    const text = await readFile(join(tools, "screenshot"), "utf8");
    assert.doesNotMatch(text, new RegExp(fileURLToPath(new URL("..", import.meta.url)).replace(/[/\\]$/, "")));
    const r = spawnSync(join(tools, "screenshot"), [join(dir, "page.html"), "375", join(dir, "s.png"), "--dark"], { env: { ...process.env, EVAL_CHROMIUM: bin }, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /s\.png/);
    assert.equal(await readFile(join(dir, "s.png"), "utf8"), "PNGpreferredColorScheme=0");
  } finally {
    await removeTree(dir);
  }
});

test("the CLI takes screenshots and request logs and rejects bad arguments", async () => {
  const dir = await makeTree({ "page.html": "<p>x</p>" });
  try {
    const bin = await fakeChromium(dir);
    const env = { ...process.env, EVAL_CHROMIUM: bin };
    const run = (args, extra = {}) => spawnSync(process.execPath, [script, ...args], { env: { ...env, ...extra }, encoding: "utf8" });
    let r = run(["screenshot", join(dir, "page.html"), "375", join(dir, "s.png"), "--height", "600"]);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(existsSync(join(dir, "s.png")));
    r = run(["screenshot", join(dir, "page.html"), "375", join(dir, "s.png")], { FAKE_FAIL: "1" });
    assert.equal(r.status, 1);
    r = run(["requests", join(dir, "page.html")], { FAKE_URLS: "file:///x.css" });
    assert.equal(r.status, 0, r.stderr);
    r = run(["requests", join(dir, "page.html")], { FAKE_URLS: "https://cdn.test/a.js" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /NOT LOCAL https:\/\/cdn\.test\/a\.js/);
    r = run(["requests", join(dir, "page.html")], { FAKE_FAIL: "1" });
    assert.equal(r.status, 1);
    for (const bad of [[], ["screenshot", "a"], ["screenshot", "a", "x", "o.png"], ["screenshot", "a", "375", "o.png", "--height"], ["screenshot", "a", "375", "o.png", "--bogus"], ["requests"]]) {
      assert.equal(run(bad).status, 2, bad.join(" "));
    }
  } finally {
    await removeTree(dir);
  }
});

const real = findChromium();
test("a real headless Chromium renders light and dark and logs a blocked request", { skip: real ? false : "no Chromium on this machine" }, async () => {
  const dir = await makeTree({
    "page.html": '<!doctype html><style>body{background:#fff}@media (prefers-color-scheme: dark){body{background:#000}}</style><link rel="stylesheet" href="https://fonts.example.invalid/a.css"><p>x</p>',
  });
  try {
    assert.equal(screenshot(join(dir, "page.html"), 375, join(dir, "l.png")).ok, true);
    assert.equal(screenshot(join(dir, "page.html"), 375, join(dir, "d.png"), { dark: true }).ok, true);
    const light = await readFile(join(dir, "l.png"));
    const dark = await readFile(join(dir, "d.png"));
    assert.notDeepEqual(light, dark);
    const r = requestLog(join(dir, "page.html"));
    assert.equal(r.loaded, true);
    assert.deepEqual(offlineFailures(r.urls), ["https://fonts.example.invalid/a.css"]);
  } finally {
    await removeTree(dir);
  }
});
