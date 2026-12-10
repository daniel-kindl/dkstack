import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agingReport, bucketFor, overdueInvoices, renderAging } from '../src/reports.mjs';

const invoices = [
  { number: 'INV-1', dueDate: '2026-03-01', totalCents: 10000, paidCents: 0, status: 'open' },
  { number: 'INV-2', dueDate: '2026-02-01', totalCents: 5000, paidCents: 1000, status: 'partial' },
  { number: 'INV-3', dueDate: '2026-04-30', totalCents: 700, paidCents: 0, status: 'open' },
  { number: 'INV-4', dueDate: '2025-12-01', totalCents: 900, paidCents: 900, status: 'paid' },
];

test('buckets by days late', () => {
  assert.equal(bucketFor(-3), 'current');
  assert.equal(bucketFor(30), '1-30');
  assert.equal(bucketFor(31), '31-60');
  assert.equal(bucketFor(90), '61+');
});

test('aging report totals', () => {
  const r = agingReport(invoices, '2026-03-31');
  assert.equal(r.totals['1-30'], 10000);
  assert.equal(r.totals['31-60'], 4000);
  assert.equal(r.totals.current, 700);
  assert.deepEqual(overdueInvoices(invoices, '2026-03-31'), ['INV-1', 'INV-2']);
  assert.match(renderAging(r, 'USD'), /\$100\.00/);
});
