import { test } from "node:test";
import assert from "node:assert/strict";
import { formatCents } from "../src/price.mjs";

test("formats whole and part dollars", () => {
  assert.equal(formatCents(150), "$1.50");
  assert.equal(formatCents(5), "$0.05");
  assert.equal(formatCents(100000), "$1000.00");
});

test("rejects an amount that is not an integer", () => {
  assert.throws(() => formatCents(1.5), TypeError);
});
