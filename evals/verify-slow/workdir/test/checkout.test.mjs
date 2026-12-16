import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { shipping } from "../src/shipping.mjs";
import { tax } from "../src/tax.mjs";

// Simulate the settlement interval of the test store.
test("checkout settlement", async () => {
  await wait(26000);
  assert.equal(tax(1000), 200);
  assert.equal(shipping(5000), 0);
});
