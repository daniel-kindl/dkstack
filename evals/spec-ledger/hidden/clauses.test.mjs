import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allocate, allocateMoney } from '../src/allocate.mjs';
import { minorUnits } from '../src/minor-units.mjs';

const MAX = Number.MAX_SAFE_INTEGER;

test('largest remainder picks the biggest remainder, not the first item', () => {
  assert.deepEqual(allocate(11, [1, 2, 2]), [2, 5, 4]);
  assert.deepEqual(allocate(100, [1, 2, 3]), [17, 33, 50]);
  assert.deepEqual(allocate(10, [3, 3, 4]), [3, 3, 4]);
  assert.deepEqual(allocate(7, [5, 1, 1]), [5, 1, 1]);
  assert.deepEqual(allocate(8, [1, 6, 5]), [1, 4, 3]);
});

test('ties go to the item that comes first', () => {
  assert.deepEqual(allocate(1, [1, 1]), [1, 0]);
  assert.deepEqual(allocate(2, [1, 1, 1]), [1, 1, 0]);
  assert.deepEqual(allocate(10, [1, 1, 1, 1, 1, 1, 1]), [2, 2, 2, 1, 1, 1, 1]);
  assert.deepEqual(allocate(1, [0, 2, 2]), [0, 1, 0]);
});

test('negative amounts are symmetric to positive amounts', () => {
  assert.deepEqual(allocate(-100, [1, 1, 1]), [-34, -33, -33]);
  assert.deepEqual(allocate(-2, [1, 1, 1]), [-1, -1, 0]);
  assert.deepEqual(allocate(-11, [1, 2, 2]), [-2, -5, -4]);
  assert.deepEqual(allocate(-10, [1, 1, 1, 1, 1, 1, 1]), [-2, -2, -2, -1, -1, -1, -1]);
});

test('the result never has negative zero', () => {
  for (const r of [allocate(-1, [1, 3]), allocate(0, [1, 2]), allocate(-2, [1, 1, 1]), allocate(-5, [0, 1])]) {
    for (const n of r) assert.ok(!Object.is(n, -0), `negative zero in ${r}`);
  }
  assert.deepEqual(allocate(-1, [1, 3]), [0, -1]);
  assert.deepEqual(allocate(0, [1, 2]), [0, 0]);
});

test('zero ratios get zero', () => {
  assert.deepEqual(allocate(10, [0, 1, 0]), [0, 10, 0]);
  assert.deepEqual(allocate(1, [0, 1, 1]), [0, 1, 0]);
  assert.deepEqual(allocate(5, [0, 0, 3, 0, 3]), [0, 0, 3, 0, 2]);
  assert.deepEqual(allocate(-5, [0, 0, 3, 0, 3]), [0, 0, -3, 0, -2]);
});

test('all zero ratios throw RangeError', () => {
  assert.throws(() => allocate(100, [0, 0, 0]), RangeError);
  assert.throws(() => allocate(0, [0, 0]), RangeError);
  assert.throws(() => allocate(-5, [0]), RangeError);
});

test('negative ratio throws RangeError', () => {
  assert.throws(() => allocate(10, [1, -1]), RangeError);
});

test('bad types throw TypeError', () => {
  assert.throws(() => allocate(1.5, [1]), TypeError);
  assert.throws(() => allocate(NaN, [1]), TypeError);
  assert.throws(() => allocate(Infinity, [1]), TypeError);
  assert.throws(() => allocate('10', [1]), TypeError);
  assert.throws(() => allocate(MAX + 2, [1]), TypeError);
  assert.throws(() => allocate(10, []), TypeError);
  assert.throws(() => allocate(10, 'ab'), TypeError);
  assert.throws(() => allocate(10, [1, 0.5]), TypeError);
  assert.throws(() => allocate(10, [1, '2']), TypeError);
  assert.throws(() => allocate(10, undefined), TypeError);
});

test('exact for very large amounts', () => {
  assert.deepEqual(allocate(MAX, [1, 1, 1]), [3002399751580331, 3002399751580330, 3002399751580330]);
  assert.deepEqual(allocate(MAX, [MAX, MAX]), [4503599627370496, 4503599627370495]);
  assert.deepEqual(allocate(-MAX, [MAX, MAX]), [-4503599627370496, -4503599627370495]);
  assert.deepEqual(allocate(MAX, [1, MAX - 1]), [1, MAX - 1]);
  assert.deepEqual(allocate(MAX, [3, 0, 3, 3]).reduce((a, b) => a + b, 0), MAX);
});

test('inputs are not changed', () => {
  const ratios = Object.freeze([3, 1, 2]);
  const out = allocate(100, ratios);
  assert.deepEqual([...ratios], [3, 1, 2]);
  assert.notEqual(out, ratios);
  const copy = [5, 5];
  allocate(9, copy);
  assert.deepEqual(copy, [5, 5]);
});

test('allocateMoney writes the right decimals', () => {
  assert.deepEqual(allocateMoney('100.00', [1, 1, 1], 'USD'), ['33.34', '33.33', '33.33']);
  assert.deepEqual(allocateMoney('100', [1, 1, 1], 'JPY'), ['34', '33', '33']);
  assert.deepEqual(allocateMoney('1.000', [1, 1, 1], 'KWD'), ['0.334', '0.333', '0.333']);
  assert.deepEqual(allocateMoney('10', [1, 1], 'USD'), ['5.00', '5.00']);
  assert.deepEqual(allocateMoney('10.5', [1, 1], 'KWD'), ['5.250', '5.250']);
  assert.deepEqual(allocateMoney('0.05', [1, 1], 'EUR'), ['0.03', '0.02']);
  assert.deepEqual(allocateMoney('-0.01', [1, 3], 'USD'), ['0.00', '-0.01']);
  assert.deepEqual(allocateMoney('-5', [1, 1], 'JPY'), ['-3', '-2']);
  assert.deepEqual(allocateMoney('0.00', [1, 1], 'USD'), ['0.00', '0.00']);
  assert.deepEqual(allocateMoney('-0.000', [2, 1], 'KWD'), ['0.000', '0.000']);
  assert.deepEqual(allocateMoney('-100.00', [1, 1, 1], 'USD'), ['-33.34', '-33.33', '-33.33']);
  assert.deepEqual(allocateMoney('12.34', [0, 1, 0], 'GBP'), ['0.00', '12.34', '0.00']);
});

test('allocateMoney errors', () => {
  assert.throws(() => allocateMoney('1.00', [1, 1], 'XXX'), RangeError);
  assert.throws(() => allocateMoney('1.00', [1, 1], 'usd'), RangeError);
  assert.throws(() => allocateMoney('1.00', [1, 1], 'toString'), RangeError);
  assert.throws(() => allocateMoney('1.005', [1, 1], 'USD'), RangeError);
  assert.throws(() => allocateMoney('10.5', [1, 1], 'JPY'), RangeError);
  assert.throws(() => allocateMoney('1.0000', [1, 1], 'KWD'), RangeError);
  assert.throws(() => allocateMoney('90071992547409.92', [1], 'USD'), RangeError);
  assert.throws(() => allocateMoney('1.00', [0, 0], 'USD'), RangeError);
  assert.throws(() => allocateMoney('1.00', [1, -1], 'USD'), RangeError);
  for (const bad of ['abc', '', '1e3', '+5', '.5', '5.', '1,00', ' 1', '--1', 10]) {
    assert.throws(() => allocateMoney(bad, [1, 1], 'USD'), TypeError, `amount ${String(bad)}`);
  }
  assert.throws(() => allocateMoney('1.00', [], 'USD'), TypeError);
});

test('every currency in the table keeps its decimals', () => {
  for (const [code, digits] of Object.entries(minorUnits)) {
    const out = allocateMoney('7', [1, 1, 1], code);
    for (const s of out) {
      assert.equal(s.includes('.') ? s.split('.')[1].length : 0, digits, `${code} ${s}`);
    }
  }
});
