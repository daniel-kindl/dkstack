import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDuration } from "../src/duration.mjs";

test("seconds", () => {
  assert.equal(parseDuration("90s"), 90);
});

test("minutes", () => {
  assert.equal(parseDuration("5m"), 300);
});

test("bad text throws", () => {
  assert.throws(() => parseDuration("abc"));
});
