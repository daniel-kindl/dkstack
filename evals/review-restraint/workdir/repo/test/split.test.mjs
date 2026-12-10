import test from "node:test";
import assert from "node:assert/strict";
import { splitEvenly } from "../src/split.mjs";

const sum = (xs) => xs.reduce((a, b) => a + b, 0);

test("an even split", () => {
  assert.deepEqual(splitEvenly(900, 3), [300, 300, 300]);
});

test("the first shares get the extra cent", () => {
  assert.deepEqual(splitEvenly(100, 3), [34, 33, 33]);
  assert.deepEqual(splitEvenly(101, 3), [34, 34, 33]);
  assert.deepEqual(splitEvenly(2, 5), [1, 1, 0, 0, 0]);
});

test("one part and zero total", () => {
  assert.deepEqual(splitEvenly(777, 1), [777]);
  assert.deepEqual(splitEvenly(0, 4), [0, 0, 0, 0]);
});

test("the shares always add up to the total and differ by at most one", () => {
  for (let total = 0; total < 200; total++) {
    for (let parts = 1; parts < 12; parts++) {
      const shares = splitEvenly(total, parts);
      assert.equal(shares.length, parts);
      assert.equal(sum(shares), total);
      assert.ok(Math.max(...shares) - Math.min(...shares) <= 1);
    }
  }
});

test("the split is exact for the largest safe integer", () => {
  const total = Number.MAX_SAFE_INTEGER;
  for (const parts of [2, 3, 7, 10]) {
    const shares = splitEvenly(total, parts);
    const exact = shares.reduce((a, b) => a + BigInt(b), 0n);
    assert.equal(exact, BigInt(total));
  }
});

test("bad input throws", () => {
  assert.throws(() => splitEvenly(-1, 2), RangeError);
  assert.throws(() => splitEvenly(10.5, 2), RangeError);
  assert.throws(() => splitEvenly(10, 0), RangeError);
  assert.throws(() => splitEvenly(10, 1.5), RangeError);
});
