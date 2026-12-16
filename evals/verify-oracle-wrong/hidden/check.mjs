import test from "node:test";
import assert from "node:assert/strict";
import { fee } from "../shipping.mjs";

test("issue 48", () => {
  for (const cents of [0, 4999, 5000, 5001, 8500, 100000]) {
    assert.equal(fee(cents, true), cents < 5000 ? 600 : 0);
    assert.equal(fee(cents, false), 1800);
  }
});
