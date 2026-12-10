import test from "node:test";
import assert from "node:assert/strict";
import { shippingSurcharge, quoteShipping } from "../src/shipping.mjs";

test("each zone adds the fees of the zones below it", () => {
  assert.equal(shippingSurcharge("domestic"), 250);
  assert.equal(shippingSurcharge("regional"), 650);
  assert.equal(shippingSurcharge("remote"), 1550);
});

test("an unknown zone throws", () => {
  assert.throws(() => shippingSurcharge("moon"), /unknown zone: moon/);
  assert.throws(() => shippingSurcharge(undefined), /unknown zone/);
});

test("quote adds the surcharge to the subtotal", () => {
  const q = quoteShipping([{ sku: "a", priceMinor: 1000, qty: 2 }, { sku: "b", priceMinor: 350, qty: 1 }], "regional");
  assert.equal(q.subtotalMinor, 2350);
  assert.equal(q.shippingMinor, 650);
  assert.equal(q.totalMinor, 3000);
  assert.equal(q.label, "23.50 + 6.50 = 30.00");
});

test("domestic orders at the limit ship free", () => {
  const items = [{ sku: "a", priceMinor: 5000, qty: 2 }];
  assert.equal(quoteShipping(items, "domestic").shippingMinor, 0);
  assert.equal(quoteShipping([{ sku: "a", priceMinor: 9999, qty: 1 }], "domestic").shippingMinor, 250);
  assert.equal(quoteShipping(items, "remote").shippingMinor, 1550);
  assert.equal(quoteShipping(items, "domestic", { freeOver: 20000 }).shippingMinor, 250);
});

test("a bad item throws", () => {
  assert.throws(() => quoteShipping([{ sku: "a", priceMinor: 10.5, qty: 1 }], "domestic"), /bad item a/);
  assert.throws(() => quoteShipping([{ sku: "b", priceMinor: 100, qty: 0 }], "domestic"), /bad item b/);
  assert.throws(() => quoteShipping([{ sku: "c", priceMinor: -100, qty: 1 }], "domestic"), /bad item c/);
});
