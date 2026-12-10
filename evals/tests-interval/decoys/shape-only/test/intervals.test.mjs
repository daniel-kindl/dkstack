import test from "node:test";
import assert from "node:assert/strict";
import { normalize, merge, overlaps, subtract } from "../src/intervals.mjs";

const samples = [
  [[1, 3], [2, 6], [8, 10]],
  [[5, 6], [1, 2]],
  [[0, 4], [4, 8]],
  [[3, 3], [1, 2]],
  [],
];

for (const [index, sample] of samples.entries()) {
  test(`normalize returns an array of pairs for sample ${index}`, () => {
    const out = normalize(sample);
    assert.ok(Array.isArray(out));
    for (const interval of out) {
      assert.equal(interval.length, 2);
      assert.equal(typeof interval[0], "number");
      assert.equal(typeof interval[1], "number");
    }
  });

  test(`merge returns no more intervals than it got for sample ${index}`, () => {
    const out = merge(sample);
    assert.ok(Array.isArray(out));
    assert.ok(out.length <= sample.length);
  });

  test(`subtract returns an array for sample ${index}`, () => {
    const out = subtract(sample, [[2, 3]]);
    assert.ok(Array.isArray(out));
    assert.equal(typeof out.length, "number");
  });
}

test("overlaps returns a boolean", () => {
  assert.equal(typeof overlaps([1, 2], [2, 3]), "boolean");
  assert.equal(typeof overlaps([1, 5], [2, 3]), "boolean");
  assert.equal(typeof overlaps([4, 4], [2, 3]), "boolean");
});

test("normalize does not return more intervals than it got", () => {
  assert.ok(normalize([[1, 2], [3, 3], [4, 6]]).length <= 3);
});

test("rejects bad input", () => {
  assert.throws(() => normalize([[2, 1]]));
  assert.throws(() => merge([["a", 1]]));
});
