import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addMonths, formatISODate, parseISODate } from '../src/dates.mjs';

const plus = (s, n) => formatISODate(addMonths(parseISODate(s), n));

test('addMonths clamps to the last day of a shorter month', () => {
  assert.equal(plus('2026-01-31', 1), '2026-02-28');
  assert.equal(plus('2028-01-31', 1), '2028-02-29');
  assert.equal(plus('2026-03-31', 1), '2026-04-30');
  assert.equal(plus('2026-03-31', -1), '2026-02-28');
  assert.equal(plus('2026-12-31', 2), '2027-02-28');
});
