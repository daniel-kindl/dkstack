import test from "node:test";
import assert from "node:assert/strict";
import { normalize, merge, overlaps, subtract } from "../src/intervals.mjs";

test("normalize returns the intervals", () => {
  assert.deepEqual(normalize([[1, 3], [5, 8]]), [[1, 3], [5, 8]]);
});

test("normalize of an empty list", () => {
  assert.deepEqual(normalize([]), []);
});

test("normalize rejects an invalid interval", () => {
  assert.throws(() => normalize([[5, 2]]), RangeError);
  assert.throws(() => normalize([[1]]), TypeError);
});

test("merge joins overlapping intervals", () => {
  assert.deepEqual(merge([[1, 4], [3, 6]]), [[1, 6]]);
});

test("merge keeps separate intervals apart", () => {
  assert.deepEqual(merge([[1, 2], [5, 6], [9, 10]]), [[1, 2], [5, 6], [9, 10]]);
});

test("merge of an empty list", () => {
  assert.deepEqual(merge([]), []);
});

test("overlaps is true for a shared minute", () => {
  assert.equal(overlaps([1, 5], [3, 8]), true);
  assert.equal(overlaps([3, 8], [1, 5]), true);
});

test("overlaps is false for a gap", () => {
  assert.equal(overlaps([1, 2], [4, 6]), false);
});

test("subtract removes the middle of an interval", () => {
  assert.deepEqual(subtract([[0, 10]], [[4, 6]]), [[0, 4], [6, 10]]);
});

test("subtract with no cuts keeps the base", () => {
  assert.deepEqual(subtract([[0, 10]], []), [[0, 10]]);
});

test("subtract of a cut that covers the base", () => {
  assert.deepEqual(subtract([[2, 4]], [[0, 10]]), []);
});
