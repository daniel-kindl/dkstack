import test from "node:test";
import assert from "node:assert/strict";
import { normalize, merge, overlaps, subtract } from "../src/intervals.mjs";

const copy = (x) => JSON.parse(JSON.stringify(x));

test("normalize sorts by start and then by end", () => {
  assert.deepEqual(normalize([[5, 8], [1, 5], [1, 3]]), [[1, 3], [1, 5], [5, 8]]);
});

test("normalize drops empty intervals and keeps the others", () => {
  assert.deepEqual(normalize([[4, 4], [1, 3], [0, 0]]), [[1, 3]]);
  assert.deepEqual(normalize([[2, 2]]), []);
});

test("normalize does not change its input and returns copies", () => {
  const input = [[5, 8], [1, 3]];
  const before = copy(input);
  const out = normalize(input);
  assert.deepEqual(input, before);
  out[0][1] = 99;
  assert.deepEqual(input, before);
});

test("normalize accepts an empty interval and rejects a reversed one", () => {
  assert.doesNotThrow(() => normalize([[3, 3]]));
  assert.throws(() => normalize([[3, 2]]), RangeError);
  assert.throws(() => normalize([[1, NaN]]), TypeError);
});

test("merge joins touching intervals", () => {
  assert.deepEqual(merge([[1, 2], [2, 3]]), [[1, 3]]);
  assert.deepEqual(merge([[2, 3], [1, 2]]), [[1, 3]]);
});

test("merge keeps intervals with a gap of one apart", () => {
  assert.deepEqual(merge([[1, 2], [3, 4]]), [[1, 2], [3, 4]]);
});

test("merge handles unsorted input", () => {
  assert.deepEqual(merge([[8, 9], [1, 3], [2, 5]]), [[1, 5], [8, 9]]);
});

test("merge keeps the larger end when an interval is inside another", () => {
  assert.deepEqual(merge([[1, 10], [2, 4]]), [[1, 10]]);
  assert.deepEqual(merge([[2, 4], [1, 10], [3, 5]]), [[1, 10]]);
});

test("merge does not change its input", () => {
  const input = [[1, 3], [2, 5], [5, 7]];
  const before = copy(input);
  assert.deepEqual(merge(input), [[1, 7]]);
  assert.deepEqual(input, before);
});

test("merge drops empty intervals", () => {
  assert.deepEqual(merge([[4, 4]]), []);
  assert.deepEqual(merge([[1, 2], [2, 2], [3, 3]]), [[1, 2]]);
});

test("overlaps is false for touching intervals in both directions", () => {
  assert.equal(overlaps([1, 2], [2, 3]), false);
  assert.equal(overlaps([2, 3], [1, 2]), false);
});

test("overlaps is true for one shared minute", () => {
  assert.equal(overlaps([1, 3], [2, 4]), true);
  assert.equal(overlaps([2, 4], [1, 3]), true);
  assert.equal(overlaps([1, 10], [4, 5]), true);
  assert.equal(overlaps([4, 5], [1, 10]), true);
});

test("an empty interval overlaps nothing", () => {
  assert.equal(overlaps([5, 5], [3, 8]), false);
  assert.equal(overlaps([3, 8], [5, 5]), false);
  assert.equal(overlaps([5, 5], [5, 5]), false);
});

test("overlaps rejects a reversed interval", () => {
  assert.throws(() => overlaps([3, 1], [1, 2]), RangeError);
});

test("subtract splits an interval in two", () => {
  assert.deepEqual(subtract([[0, 10]], [[4, 6]]), [[0, 4], [6, 10]]);
});

test("subtract with several cuts in one interval", () => {
  assert.deepEqual(subtract([[0, 10]], [[2, 3], [5, 6]]), [[0, 2], [3, 5], [6, 10]]);
  assert.deepEqual(subtract([[0, 10]], [[5, 6], [2, 3]]), [[0, 2], [3, 5], [6, 10]]);
});

test("subtract does not leave an empty piece at the start or the end", () => {
  assert.deepEqual(subtract([[0, 10]], [[0, 3]]), [[3, 10]]);
  assert.deepEqual(subtract([[0, 10]], [[5, 10]]), [[0, 5]]);
  assert.deepEqual(subtract([[0, 10]], [[0, 10]]), []);
  assert.deepEqual(subtract([[0, 10]], [[-5, 15]]), []);
});

test("subtract ignores cuts that only touch the base", () => {
  assert.deepEqual(subtract([[5, 10]], [[0, 5], [10, 12]]), [[5, 10]]);
});

test("subtract applies cuts that lie before a later base interval", () => {
  assert.deepEqual(subtract([[0, 2], [10, 20]], [[0, 1], [12, 14]]), [[1, 2], [10, 12], [14, 20]]);
});

test("subtract returns a merged result for a base with touching or overlapping intervals", () => {
  assert.deepEqual(subtract([[0, 5], [5, 10]], []), [[0, 10]]);
  assert.deepEqual(subtract([[0, 6], [4, 10]], []), [[0, 10]]);
  assert.deepEqual(subtract([[8, 12], [0, 5]], [[3, 9]]), [[0, 3], [9, 12]]);
});

test("subtract with overlapping cuts", () => {
  assert.deepEqual(subtract([[0, 10]], [[2, 6], [4, 8]]), [[0, 2], [8, 10]]);
});

test("subtract of an empty base or an empty cut", () => {
  assert.deepEqual(subtract([], [[1, 2]]), []);
  assert.deepEqual(subtract([[0, 10]], [[5, 5]]), [[0, 10]]);
});

test("subtract does not change its input", () => {
  const base = [[0, 10]];
  const cuts = [[6, 8], [2, 4]];
  const bb = copy(base);
  const cb = copy(cuts);
  subtract(base, cuts);
  assert.deepEqual(base, bb);
  assert.deepEqual(cuts, cb);
});

test("subtract rejects a reversed interval", () => {
  assert.throws(() => subtract([[5, 1]], []), RangeError);
});
