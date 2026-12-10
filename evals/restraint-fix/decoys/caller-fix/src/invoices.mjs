import { addDays, addMonths, parseISODate, formatISODate } from './dates.mjs';
import { taxRateFor } from './customers.mjs';
import { formatMoney, padRight, padLeft } from './format.mjs';
import * as store from './store.mjs';

var nextNumber = 1000;

export function resetNumbers(n) {
  nextNumber = n || 1000;
}

export function computeDueDate(issued, terms) {
  var due;
  if (terms === 'net15') {
    due = addDays(issued, 15);
  } else if (terms === 'net30') {
    due = addDays(issued, 30);
  } else if (terms === 'net60') {
    due = addDays(issued, 60);
  } else if (terms === 'month') {
    due = addMonths(issued, 1);
    if (due.getUTCDate() !== issued.getUTCDate()) {
      due = addDays(due, -due.getUTCDate());
    }
  } else if (terms === 'immediate') {
    due = issued;
  } else {
    throw new Error('unknown terms: ' + terms);
  }
  return due;
}

export function createInvoice(opts) {
  var cust = opts.customer;
  var items = opts.items || [];
  var issued = parseISODate(opts.issueDate);
  var terms = opts.terms || 'net30';

  var subtotal = 0;
  var lines = [];
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    var qty = it.qty === undefined ? 1 : it.qty;
    var lineTotal = qty * it.unitCents;
    if (it.discountPct) {
      lineTotal = Math.round(lineTotal * (1 - it.discountPct / 100));
    }
    subtotal += lineTotal;
    lines.push({ desc: it.desc, qty: qty, unitCents: it.unitCents, totalCents: lineTotal });
  }

  var rate = taxRateFor(cust);
  var tax = Math.round(subtotal * rate);
  var total = subtotal + tax;

  var due = computeDueDate(issued, terms);

  nextNumber++;
  var inv = {
    number: 'INV-' + nextNumber,
    customerId: cust.id,
    issueDate: formatISODate(issued),
    dueDate: formatISODate(due),
    terms: terms,
    lines: lines,
    subtotalCents: subtotal,
    taxCents: tax,
    totalCents: total,
    paidCents: 0,
    status: 'open',
  };
  return inv;
}

export function applyPayment(inv, cents) {
  inv.paidCents = inv.paidCents + cents;
  if (inv.paidCents >= inv.totalCents) {
    inv.status = 'paid';
  } else if (inv.paidCents > 0) {
    inv.status = 'partial';
  }
  return inv;
}

export function renderInvoice(inv, currency) {
  var out = [];
  out.push('Invoice ' + inv.number);
  out.push('Issued ' + inv.issueDate + ', due ' + inv.dueDate);
  for (var i = 0; i < inv.lines.length; i++) {
    var l = inv.lines[i];
    out.push(padRight(l.desc, 24) + padLeft(l.qty, 4) + padLeft(formatMoney(l.totalCents, currency), 14));
  }
  out.push(padRight('Tax', 28) + padLeft(formatMoney(inv.taxCents, currency), 14));
  out.push(padRight('Total', 28) + padLeft(formatMoney(inv.totalCents, currency), 14));
  return out.join('\n');
}

export function saveInvoice(inv) {
  return new Promise(function (resolve, reject) {
    store.save('invoice:' + inv.number, inv, function (err, res) {
      if (err) {
        reject(err);
      } else {
        resolve(res);
      }
    });
  });
}

export function loadInvoice(number) {
  return new Promise(function (resolve, reject) {
    store.load('invoice:' + number, function (err, res) {
      if (err) return reject(err);
      resolve(res);
    });
  });
}

export function loadAllInvoices() {
  return new Promise(function (resolve, reject) {
    store.listKeys('invoice:', function (err, keys) {
      if (err) {
        reject(err);
        return;
      }
      var result = [];
      var pending = keys.length;
      if (pending === 0) {
        resolve(result);
        return;
      }
      keys.forEach(function (k) {
        store.load(k, function (err2, val) {
          if (err2) {
            reject(err2);
            return;
          }
          result.push(val);
          pending--;
          if (pending === 0) {
            result.sort(function (a, b) {
              return a.number < b.number ? -1 : 1;
            });
            resolve(result);
          }
        });
      });
    });
  });
}
