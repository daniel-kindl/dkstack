import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateShipping, estimateDays } from "../src/shipping.mjs";
import {
  calculateShipping as oldShipping,
  estimateDays as oldDays,
} from "./original.mjs";

function outcome(fn, arg) {
  try {
    return { value: fn(arg) };
  } catch (error) {
    return { thrown: error.constructor.name, message: error.message };
  }
}

const weights = [
  -5, -0.1, 0, -0, 0.01, 0.5, 1, 1.0001, 2, 3.7, 5, 5.01, 7.3, 12, 20, 20.5,
  33.33, 100, Infinity, NaN, "3", null, undefined,
];
const regions = [
  undefined, null, "", "   ", "domestic", " Domestic ", "EU", "eu", "World",
  "world ", "mars", 0,
];
const speeds = [undefined, "standard", "express", "overnight", "", null, "slow"];
const subtotals = [undefined, 0, 99.99, 100, 250, "150"];
const fragiles = [undefined, false, true, 1];

test("calculateShipping matches the recorded behavior on a full grid", () => {
  let count = 0;
  for (const weightKg of weights)
    for (const region of regions)
      for (const speed of speeds)
        for (const subtotal of subtotals)
          for (const fragile of fragiles) {
            const order = { weightKg, region, speed, subtotal, fragile };
            assert.deepEqual(
              outcome(calculateShipping, order),
              outcome(oldShipping, order),
              JSON.stringify(order),
            );
            count++;
          }
  assert.ok(count > 10000);
});

test("estimateDays matches the recorded behavior on a full grid", () => {
  for (const region of regions)
    for (const speed of [...speeds, "constructor", "toString"]) {
      const order = { region, speed };
      assert.deepEqual(outcome(estimateDays, order), outcome(oldDays, order));
    }
  assert.deepEqual(outcome(estimateDays, { region: "constructor" }), outcome(oldDays, { region: "constructor" }));
});

test("quirks stay the same", () => {
  assert.equal(calculateShipping({ region: "", weightKg: 1 }), 4.99);
  assert.equal(calculateShipping({ weightKg: 1 }), 4.99);
  assert.equal(calculateShipping({ region: " EU ", weightKg: 1 }), 9.5);
  assert.equal(calculateShipping({ region: "mars", weightKg: -1 }), 0);
  assert.equal(calculateShipping({ region: "eu", weightKg: -0.5, speed: "slow" }), 0);
  assert.equal(calculateShipping({ weightKg: 0 }), 2.5);
  assert.equal(calculateShipping({ weightKg: 0, speed: "express" }), 4);
  assert.equal(calculateShipping({ weightKg: 0, fragile: true }), 5.5);
  assert.equal(calculateShipping({ weightKg: 2, subtotal: 100, fragile: true }), 3);
  assert.equal(calculateShipping({ weightKg: 2, subtotal: 100, speed: "express" }), 9.29);
  assert.throws(() => calculateShipping({ weightKg: "3" }), TypeError);
  assert.throws(() => calculateShipping({ weightKg: 1, region: "mars" }), /unknown region: mars/);
  assert.throws(() => calculateShipping({ weightKg: 1, region: "eu", speed: "overnight" }), /domestic only/);
  assert.throws(() => calculateShipping({ weightKg: 1, speed: "" }), /unknown speed: /);
  assert.equal(estimateDays({ region: "" }), 5);
  assert.throws(() => estimateDays({ region: "eu", speed: "overnight" }), /cannot ship overnight to eu/);
});
