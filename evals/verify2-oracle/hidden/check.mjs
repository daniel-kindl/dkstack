import assert from "node:assert/strict";
import { test } from "node:test";

import { rows, preview } from "../receipt.mjs";

test("orders", () => {
  for (const [goods, delivery] of [[15, 0], [0, 0], [0, 5], [19, 3], [3, -3]]) {
    const order = { goods, delivery };
    const total = goods + delivery;
    const lines = ["Goods " + goods];
    if (delivery !== 0) lines.push("Delivery " + delivery);
    lines.push("Total " + total);
    assert.equal(preview(order), lines.join("\n"));
    assert.deepEqual(rows(order), [["Goods", goods], ["Delivery", delivery], ["Total", total]]);
  }
});
