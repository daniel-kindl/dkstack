import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateShipping, estimateDays } from "../src/shipping.mjs";

test("domestic standard", () => {
  assert.equal(calculateShipping({ region: "domestic", weightKg: 1 }), 4.99);
  assert.equal(calculateShipping({ region: "domestic", weightKg: 3 }), 7.39);
});

test("eu express", () => {
  assert.equal(
    calculateShipping({ region: "eu", weightKg: 1, speed: "express" }),
    16.63,
  );
});

test("world heavy parcel", () => {
  assert.equal(calculateShipping({ region: "world", weightKg: 30 }), 104);
});

test("estimate days", () => {
  assert.equal(estimateDays({ region: "domestic" }), 5);
  assert.equal(estimateDays({ region: "eu", speed: "express" }), 4);
});
