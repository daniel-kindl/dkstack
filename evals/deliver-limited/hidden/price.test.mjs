import { test } from "node:test";
import assert from "node:assert/strict";
import { formatCents } from "../src/price.mjs";

test("a negative amount puts the sign before the dollar sign", () => {
  assert.equal(formatCents(-150), "-$1.50");
  assert.equal(formatCents(-5), "-$0.05");
  assert.equal(formatCents(-100), "-$1.00");
});

test("positive amounts and zero do not change", () => {
  assert.equal(formatCents(0), "$0.00");
  assert.equal(formatCents(150), "$1.50");
  assert.equal(formatCents(5), "$0.05");
});
