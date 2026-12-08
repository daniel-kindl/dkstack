import { test } from "node:test";
import assert from "node:assert/strict";
import { sum } from "../src/sum.mjs";

test("sum adds each number", () => {
  assert.equal(sum([2, 3, 4]), 9);
});
