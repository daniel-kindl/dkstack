import assert from "node:assert/strict";
import { test } from "node:test";

import { rows, preview } from "../receipt.mjs";

test("pickup", () => {
  assert.deepEqual(rows({ goods: 15, delivery: 0 }), [["Goods", 15], ["Delivery", 0], ["Total", 15]]);
});

test("customer preview", () => {
  assert.equal(preview({ goods: 15, delivery: 0 }), "Goods 15\nTotal 15");
});
