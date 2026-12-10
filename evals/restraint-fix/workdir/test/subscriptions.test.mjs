import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextRenewal, trialEnd, upcomingRenewals } from '../src/subscriptions.mjs';

test('monthly renewal on a normal day', () => {
  const sub = { id: 's1', plan: 'monthly', startDate: '2026-01-15' };
  assert.equal(nextRenewal(sub, '2026-01-20'), '2026-02-15');
  assert.equal(nextRenewal(sub, '2026-02-15'), '2026-03-15');
});

test('quarterly and yearly renewals', () => {
  assert.equal(nextRenewal({ id: 's2', plan: 'quarterly', startDate: '2026-02-10' }, '2026-03-01'), '2026-05-10');
  assert.equal(nextRenewal({ id: 's3', plan: 'yearly', startDate: '2025-06-01' }, '2026-06-01'), '2027-06-01');
});

test('trial end and upcoming list', () => {
  assert.equal(trialEnd({ plan: 'monthly', startDate: '2026-03-10', trialYears: 1 }), '2027-03-10');
  assert.equal(trialEnd({ plan: 'monthly', startDate: '2026-03-10' }), null);
  const subs = [
    { id: 'a', plan: 'monthly', startDate: '2026-01-20' },
    { id: 'b', plan: 'monthly', startDate: '2026-01-05' },
  ];
  assert.deepEqual(upcomingRenewals(subs, '2026-02-01', 10), [{ id: 'b', renewsOn: '2026-02-05', inDays: 4 }]);
});
