import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, addMonths, daysBetween, endOfMonth, formatISODate, isLeapYear, nextBusinessDay, parseISODate } from '../src/dates.mjs';

const iso = (d) => formatISODate(d);

test('addDays crosses month and year ends', () => {
  assert.equal(iso(addDays(parseISODate('2026-12-30'), 3)), '2027-01-02');
  assert.equal(iso(addDays(parseISODate('2028-02-28'), 1)), '2028-02-29');
});

test('addMonths moves a mid month date', () => {
  assert.equal(iso(addMonths(parseISODate('2026-01-15'), 1)), '2026-02-15');
  assert.equal(iso(addMonths(parseISODate('2026-11-10'), 3)), '2027-02-10');
  assert.equal(iso(addMonths(parseISODate('2026-03-10'), -2)), '2026-01-10');
});

test('daysBetween counts whole days', () => {
  assert.equal(daysBetween(parseISODate('2026-01-01'), parseISODate('2026-03-01')), 59);
  assert.equal(daysBetween(parseISODate('2026-03-01'), parseISODate('2026-01-01')), -59);
});

test('leap years and month ends', () => {
  assert.equal(isLeapYear(2000), true);
  assert.equal(isLeapYear(1900), false);
  assert.equal(iso(endOfMonth(parseISODate('2028-02-10'))), '2028-02-29');
});

test('nextBusinessDay skips the weekend', () => {
  assert.equal(iso(nextBusinessDay(parseISODate('2026-12-11'))), '2026-12-14');
});

test('parseISODate rejects impossible dates', () => {
  assert.throws(() => parseISODate('2026-02-30'));
  assert.throws(() => parseISODate('hello'));
});
