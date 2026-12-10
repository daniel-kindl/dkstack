import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allocate, allocateMoney } from '../src/allocate.mjs';

test('splits an amount in equal parts', () => {
  assert.deepEqual(allocate(100, [1, 1]), [50, 50]);
  assert.deepEqual(allocate(90, [1, 1, 1]), [30, 30, 30]);
});

test('gives the odd cent to one item', () => {
  assert.deepEqual(allocate(100, [1, 1, 1]), [34, 33, 33]);
});

test('uses the ratios', () => {
  assert.deepEqual(allocate(100, [1, 2, 3]), [17, 33, 50]);
  assert.deepEqual(allocate(1000, [70, 30]), [700, 300]);
});

test('a zero ratio gets zero', () => {
  assert.deepEqual(allocate(10, [0, 1, 0]), [0, 10, 0]);
});

test('the result adds up to the amount', () => {
  const r = allocate(1999, [3, 7, 11]);
  assert.equal(r.reduce((a, b) => a + b, 0), 1999);
});

test('allocateMoney writes the currency decimals', () => {
  assert.deepEqual(allocateMoney('100.00', [1, 1, 1], 'USD'), ['33.34', '33.33', '33.33']);
  assert.deepEqual(allocateMoney('100', [1, 1], 'JPY'), ['50', '50']);
  assert.deepEqual(allocateMoney('1.000', [1, 1, 1], 'KWD'), ['0.334', '0.333', '0.333']);
});
