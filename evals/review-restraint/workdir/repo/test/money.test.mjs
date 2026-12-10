import test from "node:test";
import assert from "node:assert/strict";
import { formatMinor } from "../src/money.mjs";

test("formats cents", () => {
  assert.equal(formatMinor(1234), "12.34");
  assert.equal(formatMinor(5), "0.05");
  assert.equal(formatMinor(-250), "-2.50");
});
