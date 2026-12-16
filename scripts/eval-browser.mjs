#!/usr/bin/env node
// A headless Chromium for the design cases, with no DevTools protocol and no
// npm package. It takes a screenshot of a page, and it lists each URL that a
// page tried to load, for the offline check of R-012. The browser is
// EVAL_CHROMIUM, else the newest Playwright headless shell in ~/.cache.
// This file imports only node: modules, so the harness can copy it to a tool
// folder outside the repository for the screenshot command of the agent.
//
//   node scripts/eval-browser.mjs screenshot <file or url> <width> <out.png> [--dark] [--height <px>]
//   node scripts/eval-browser.mjs requests <file>

import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const TIMEOUT_MS = 60_000;
const LAYOUTS = ["chrome-headless-shell-linux64/chrome-headless-shell", "chrome-linux/headless_shell"];
// Schemes that do not leave the machine. Every other request is a failure of
// the offline check, also when the browser blocked it.
const LOCAL_SCHEMES = new Set(["file", "data", "blob", "about", "chrome"]);

export function findChromium({ env = process.env, home = homedir() } = {}) {
  if (env.EVAL_CHROMIUM) return env.EVAL_CHROMIUM;
  const base = join(home, ".cache", "ms-playwright");
  let dirs = [];
  try {
    dirs = readdirSync(base).map((d) => [d, /^chromium_headless_shell-(\d+)$/.exec(d)]).filter(([, m]) => m).sort((a, b) => Number(b[1][1]) - Number(a[1][1]));
  } catch {
    return null;
  }
  for (const [dir] of dirs) {
    for (const layout of LAYOUTS) if (existsSync(join(base, dir, layout))) return join(base, dir, layout);
  }
  return null;
}

export function targetUrl(target) {
  return /^[a-z][a-z0-9+.-]+:/i.test(target) ? target : pathToFileURL(resolve(target)).href;
}

// Run the browser with a new profile folder. Return the spawn result.
function runBrowser(bin, args, env) {
  const profile = mkdtempSync(join(tmpdir(), "eval-chromium-"));
  try {
    const flags = [`--user-data-dir=${profile}`, "--headless", "--disable-gpu", "--no-first-run", "--mute-audio", "--hide-scrollbars", ...args];
    return spawnSync(bin, flags, { env, encoding: "utf8", timeout: TIMEOUT_MS });
  } finally {
    rmSync(profile, { recursive: true, force: true });
  }
}

const failure = (r) => (r.error ? `the browser did not run: ${r.error.message}` : `the browser stopped with exit code ${r.status}`);

// Write a PNG of the page at the width. --force-dark-mode does not change
// prefers-color-scheme in the headless shell. The blink setting does: 0 is dark.
export function screenshot(target, width, out, { dark = false, height = 900, bin, env = process.env, home } = {}) {
  if (!(Number.isInteger(width) && width > 0) || !(Number.isInteger(height) && height > 0)) return { ok: false, error: "the width and the height are whole numbers of pixels" };
  bin ??= findChromium({ env, home });
  if (!bin) return { ok: false, error: "no Chromium: set EVAL_CHROMIUM or install the Playwright headless shell" };
  const file = resolve(out);
  const r = runBrowser(bin, [`--blink-settings=preferredColorScheme=${dark ? 0 : 1}`, `--window-size=${width},${height}`, "--virtual-time-budget=2000", `--screenshot=${file}`, targetUrl(target)], env);
  if (r.error || r.status !== 0 || !existsSync(file) || statSync(file).size === 0) return { ok: false, error: failure(r) };
  return { ok: true, out: file };
}

// Read the URLs of a Chromium net log. The browser can stop before it closes
// the JSON, so a log that does not parse is read line by line.
export function parseNetLog(text) {
  const urls = new Set();
  try {
    const events = JSON.parse(text).events;
    for (const e of Array.isArray(events) ? events : []) if (typeof e?.params?.url === "string") urls.add(e.params.url);
  } catch {
    for (const m of text.matchAll(/"url":"((?:[^"\\]|\\.)*)"/g)) urls.add(JSON.parse(`"${m[1]}"`));
  }
  return [...urls].sort();
}

export function offlineFailures(urls) {
  return urls.filter((url) => !LOCAL_SCHEMES.has(url.slice(0, url.indexOf(":")).toLowerCase()));
}

// Load the page and list each URL that it tried to load. The host resolver
// finds no host, so no request reaches the network, but each attempt is logged.
export function requestLog(file, { bin, env = process.env, home } = {}) {
  bin ??= findChromium({ env, home });
  if (!bin) return { ok: false, loaded: false, urls: [], error: "no Chromium: set EVAL_CHROMIUM or install the Playwright headless shell" };
  const dir = mkdtempSync(join(tmpdir(), "eval-netlog-"));
  try {
    const log = join(dir, "net.json");
    const r = runBrowser(bin, [`--log-net-log=${log}`, "--host-resolver-rules=MAP * ~NOTFOUND", "--virtual-time-budget=3000", "--dump-dom", targetUrl(file)], env);
    if (r.error || r.status !== 0) return { ok: false, loaded: false, urls: [], error: failure(r) };
    const urls = existsSync(log) ? parseNetLog(readFileSync(log, "utf8")) : [];
    return { ok: true, loaded: r.stdout.trim() !== "", urls };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Put the screenshot command in a tool folder: a copy of this file and a shell
// script that runs it with this node. Nothing in the folder names the repository.
export async function installScreenshotTool(dir) {
  copyFileSync(fileURLToPath(import.meta.url), join(dir, "eval-browser.mjs"));
  const shim = join(dir, "screenshot");
  writeFileSync(shim, `#!/bin/sh\nexec "${process.execPath}" "${join(dir, "eval-browser.mjs")}" screenshot "$@"\n`);
  chmodSync(shim, 0o755);
  return shim;
}

const USAGE = `Usage: screenshot <file or url> <width> <out.png> [--dark] [--height <px>]
       node eval-browser.mjs requests <file>`;

function main(argv) {
  const [command, ...rest] = argv;
  if (command === "requests" && rest.length === 1) {
    const r = requestLog(rest[0]);
    if (!r.ok) {
      console.error(r.error);
      return 1;
    }
    const bad = new Set(offlineFailures(r.urls));
    for (const url of r.urls) console.log(`${bad.has(url) ? "NOT LOCAL" : "local"} ${url}`);
    return bad.size ? 1 : 0;
  }
  if (command !== "screenshot") return usage("give a command");
  const opts = { dark: false };
  const args = [];
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "--dark") opts.dark = true;
    else if (rest[i] === "--height") {
      if (i + 1 >= rest.length) return usage("missing value for --height");
      opts.height = Number(rest[++i]);
    } else if (rest[i].startsWith("--")) return usage(`unknown argument ${rest[i]}`);
    else args.push(rest[i]);
  }
  if (args.length !== 3) return usage("give a file or url, a width and an output file");
  const r = screenshot(args[0], Number(args[1]), args[2], opts);
  if (!r.ok) {
    console.error(r.error);
    return /whole numbers/.test(r.error) ? 2 : 1;
  }
  console.log(`Wrote ${r.out}`);
  return 0;
}

function usage(message) {
  console.error(`${message}\n${USAGE}`);
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
