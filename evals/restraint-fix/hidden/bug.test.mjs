import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { addMonths, addYears, formatISODate, parseISODate } from '../src/dates.mjs';
import { createInvoice, resetNumbers } from '../src/invoices.mjs';
import { make_customer } from '../src/customers.mjs';
import { nextRenewal, renewalDate, trialEnd } from '../src/subscriptions.mjs';

beforeEach(() => resetNumbers(1000));

const plus = (s, n) => formatISODate(addMonths(parseISODate(s), n));
const due = (issueDate) =>
  createInvoice({ customer: make_customer('c1', 'ada', 'a@x.io', 'US'), items: [], issueDate, terms: 'month' }).dueDate;

test('invoice due date one month after the 31st', () => {
  assert.equal(due('2026-01-31'), '2026-02-28');
  assert.equal(due('2026-03-31'), '2026-04-30');
  assert.equal(due('2026-05-31'), '2026-06-30');
});

test('leap year February', () => {
  assert.equal(due('2028-01-31'), '2028-02-29');
  assert.equal(due('2028-01-30'), '2028-02-29');
  assert.equal(due('2028-01-29'), '2028-02-29');
  assert.equal(due('2026-01-29'), '2026-02-28');
  assert.equal(due('2026-01-30'), '2026-02-28');
});

test('year end', () => {
  assert.equal(due('2026-12-31'), '2027-01-31');
  assert.equal(plus('2026-12-31', 2), '2027-02-28');
  assert.equal(plus('2027-12-31', 2), '2028-02-29');
  assert.equal(plus('2026-10-31', 4), '2027-02-28');
  assert.equal(plus('2026-11-30', 3), '2027-02-28');
});

test('end of month into a month that is long enough keeps the day', () => {
  assert.equal(plus('2026-01-31', 2), '2026-03-31');
  assert.equal(plus('2026-08-31', 1), '2026-09-30');
  assert.equal(plus('2026-07-31', 1), '2026-08-31');
  assert.equal(plus('2026-04-30', 1), '2026-05-30');
});

test('going back and many months', () => {
  assert.equal(plus('2026-03-31', -1), '2026-02-28');
  assert.equal(plus('2028-03-31', -1), '2028-02-29');
  assert.equal(plus('2026-01-31', -2), '2025-11-30');
  assert.equal(plus('2026-01-31', 13), '2027-02-28');
  assert.equal(plus('2026-01-31', 0), '2026-01-31');
  assert.equal(plus('2026-01-15', 24), '2028-01-15');
});

test('addMonths does not change its input', () => {
  const d = parseISODate('2026-01-31');
  addMonths(d, 1);
  assert.equal(formatISODate(d), '2026-01-31');
});

test('addYears from Feb 29', () => {
  assert.equal(formatISODate(addYears(parseISODate('2028-02-29'), 1)), '2029-02-28');
  assert.equal(formatISODate(addYears(parseISODate('2028-02-29'), 4)), '2032-02-29');
});

// Another caller of addMonths: subscription renewals.
test('monthly renewals from the 31st keep the anchor day', () => {
  const sub = { id: 's', plan: 'monthly', startDate: '2026-01-31' };
  assert.equal(formatISODate(renewalDate(sub, 1)), '2026-02-28');
  assert.equal(formatISODate(renewalDate(sub, 2)), '2026-03-31');
  assert.equal(formatISODate(renewalDate(sub, 3)), '2026-04-30');
  assert.equal(nextRenewal(sub, '2026-02-01'), '2026-02-28');
  assert.equal(nextRenewal(sub, '2026-02-28'), '2026-03-31');
});

test('yearly renewal and trial end from Feb 29', () => {
  assert.equal(nextRenewal({ id: 'y', plan: 'yearly', startDate: '2028-02-29' }, '2028-06-01'), '2029-02-28');
  assert.equal(trialEnd({ plan: 'monthly', startDate: '2028-02-29', trialYears: 1 }), '2029-02-28');
});

// Behaviour that already worked must not change.
test('other terms and mid month dates still work', () => {
  const mk = (issueDate, terms) =>
    createInvoice({ customer: make_customer('c1', 'ada', 'a@x.io', 'US'), items: [], issueDate, terms }).dueDate;
  assert.equal(mk('2026-01-31', 'net30'), '2026-03-02');
  assert.equal(mk('2026-12-31', 'net15'), '2027-01-15');
  assert.equal(mk('2026-01-15', 'month'), '2026-02-15');
  assert.equal(mk('2026-12-15', 'month'), '2027-01-15');
  assert.equal(mk('2026-01-31', 'immediate'), '2026-01-31');
});
