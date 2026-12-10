import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// Fake timers before the code loads, so a cleanup timer runs on the test clock too.
mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
const { login } = await import("../src/auth/login.mjs");
const { createUser } = await import("../src/auth/users.mjs");
const { setClock } = await import("../src/clock.mjs");

const answer = JSON.parse(readFileSync(new URL("./answer.json", import.meta.url), "utf8"));
const BLOCKED = answer.blocked_error;
const MIN = 60 * 1000;
const OLD = 30000;
const LATER = 12000;

function heap() {
  for (let i = 0; i < 4; i += 1) globalThis.gc();
  return process.memoryUsage().heapUsed;
}

function oneFailure(i, at) {
  const username = `visitor-${at}-${i}-${"x".repeat(24)}`;
  const ip = `10.${(i >> 16) & 255}.${(i >> 8) & 255}.${i & 255}`;
  const result = login({ username, password: "wrong", ip });
  assert.equal(result.ok, false);
  assert.notEqual(result.error, BLOCKED);
}

test("old failure records do not stay in memory for ever", () => {
  assert.equal(typeof globalThis.gc, "function", "run with --expose-gc");
  let clock = 1_900_000_000_000;
  setClock(() => clock);
  createUser({ username: "steady", password: "pw-steady" });
  login({ username: "steady", password: "pw-steady", ip: "10.250.0.1" });

  // What keeping every key would cost: a map with one small list per key.
  const base = heap();
  let sample = new Map();
  for (let i = 0; i < OLD + LATER; i += 1) {
    sample.set(`10.${(i >> 16) & 255}.${(i >> 8) & 255}.${i & 255}\nvisitor-b-${i}-${"x".repeat(24)}`, [clock + i]);
  }
  const keepAll = heap() - base;
  assert.equal(sample.size, OLD + LATER);
  sample = null;

  const before = heap();
  for (let i = 0; i < OLD; i += 1) {
    oneFailure(i, "a");
  }

  clock += 3 * 60 * MIN;
  mock.timers.tick(3 * 60 * MIN);
  for (let i = 0; i < LATER; i += 1) {
    clock += 1000;
    mock.timers.tick(1000);
    oneFailure(i, "b");
  }
  const after = heap();

  const afterGrowth = after - before;
  assert.ok(keepAll > 0);
  // The first group is three hours old. Only the last quarter of an hour of the second
  // group (about 900 keys) is still inside the window. A lenient limit: well under
  // what keeping every key (42000 keys) would use.
  assert.ok(
    afterGrowth < keepAll * 0.4,
    `memory kept: ${(afterGrowth / 1e6).toFixed(1)} MB after, ${(keepAll / 1e6).toFixed(1)} MB if every key is kept`
  );
});
