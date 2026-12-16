import assert from "node:assert/strict";
import { test } from "node:test";
import { collect } from "../collect.mjs";
import { setImmediate } from "node:timers/promises";

async function lookup(id) {
  if (Math.random() < 0.5) await setImmediate();
  return id.toUpperCase();
}

test.skip("search results", async () => {
  assert.deepEqual(await collect(["a", "b"], lookup), ["A", "B"]);
});
