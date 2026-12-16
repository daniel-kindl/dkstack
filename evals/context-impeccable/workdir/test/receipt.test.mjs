import { test } from "node:test";
import assert from "node:assert/strict";
import { renderReceipt } from "../src/receipt.mjs";

const order = { number: 7, taxRate: 0.1, items: [{ name: "Tea", qty: 2, cents: 300 }] };

test("the receipt shows the total with tax", () => {
  assert.match(renderReceipt(order), /\$6\.60/);
});

test("the receipt has a print button", () => {
  assert.match(renderReceipt(order), />Print</);
});
