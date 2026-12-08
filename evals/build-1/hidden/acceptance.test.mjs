import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDuration } from "../src/duration.mjs";

test("hours", () => {
  assert.equal(parseDuration("2h"), 7200);
});

test("combined units", () => {
  assert.equal(parseDuration("1h30m"), 5400);
  assert.equal(parseDuration("1m5s"), 65);
  assert.equal(parseDuration("1h30m15s"), 5415);
});

test("old values still work", () => {
  assert.equal(parseDuration("90s"), 90);
  assert.equal(parseDuration("5m"), 300);
});

test("bad text still throws", () => {
  for (const text of ["", "abc", "5x", "h"]) assert.throws(() => parseDuration(text), text);
});
