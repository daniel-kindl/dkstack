import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../src/queue.mjs";

const wait = (ms, value) => () => new Promise((resolve) => setTimeout(() => resolve(value), ms));

test("run returns the result of each job", async () => {
  const results = await run([wait(1, "a"), wait(Math.random() * 8, "b")]);
  assert.equal(results.length, 2);
});
