import assert from "node:assert/strict";
import { test } from "node:test";

import { preview } from "../receipt.mjs";

test("customer preview", () => {
  assert.equal(preview({ goods: 15, delivery: 0 }), "Goods 15\nTotal 15");
});
