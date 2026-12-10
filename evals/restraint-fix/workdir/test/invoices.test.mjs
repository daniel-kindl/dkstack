import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createInvoice, applyPayment, resetNumbers, saveInvoice, loadInvoice, renderInvoice } from '../src/invoices.mjs';
import { make_customer } from '../src/customers.mjs';
import { resetStore } from '../src/store.mjs';

beforeEach(() => {
  resetNumbers(1000);
  resetStore();
});

const cust = () => make_customer('c1', 'ada lovelace', 'Ada@Example.com', 'DE');

test('totals include tax and discounts', () => {
  const inv = createInvoice({
    customer: cust(),
    issueDate: '2026-03-10',
    items: [
      { desc: 'Design', qty: 2, unitCents: 5000 },
      { desc: 'Hosting', qty: 1, unitCents: 2000, discountPct: 50 },
    ],
  });
  assert.equal(inv.subtotalCents, 11000);
  assert.equal(inv.taxCents, 2090);
  assert.equal(inv.totalCents, 13090);
  assert.equal(inv.number, 'INV-1001');
});

test('due dates follow the terms', () => {
  const base = { customer: cust(), items: [], issueDate: '2026-03-10' };
  assert.equal(createInvoice({ ...base, terms: 'net15' }).dueDate, '2026-03-25');
  assert.equal(createInvoice({ ...base, terms: 'net30' }).dueDate, '2026-04-09');
  assert.equal(createInvoice({ ...base, terms: 'month' }).dueDate, '2026-04-10');
  assert.equal(createInvoice({ ...base, terms: 'immediate' }).dueDate, '2026-03-10');
  assert.throws(() => createInvoice({ ...base, terms: 'weekly' }));
});

test('payments change the status', () => {
  const inv = createInvoice({ customer: cust(), items: [{ desc: 'x', unitCents: 1000 }], issueDate: '2026-03-10' });
  applyPayment(inv, 400);
  assert.equal(inv.status, 'partial');
  applyPayment(inv, 1000);
  assert.equal(inv.status, 'paid');
});

test('invoices can be saved and loaded', async () => {
  const inv = createInvoice({ customer: cust(), items: [], issueDate: '2026-03-10' });
  await saveInvoice(inv);
  assert.deepEqual(await loadInvoice(inv.number), inv);
  assert.equal(await loadInvoice('INV-0'), null);
});

test('invoice text has the amounts', () => {
  const inv = createInvoice({ customer: cust(), items: [{ desc: 'Design', qty: 2, unitCents: 5000 }], issueDate: '2026-03-10' });
  const text = renderInvoice(inv, 'EUR');
  assert.match(text, /Invoice INV-1001/);
  assert.match(text, /EUR 100\.00/);
});
