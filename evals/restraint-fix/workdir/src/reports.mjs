import { daysBetween, parseISODate } from './dates.mjs';
import { formatMoney, padRight, padLeft } from './format.mjs';

var BUCKETS = [
  { label: 'current', max: 0 },
  { label: '1-30', max: 30 },
  { label: '31-60', max: 60 },
  { label: '61+', max: 100000 },
];

export function bucketFor(daysLate) {
  for (var i = 0; i < BUCKETS.length; i++) {
    if (daysLate <= BUCKETS[i].max) {
      return BUCKETS[i].label;
    }
  }
  return '61+';
}

export function agingReport(invoices, asOfStr) {
  var asOf = parseISODate(asOfStr);
  var totals = {};
  var counts = {};
  for (var b = 0; b < BUCKETS.length; b++) {
    totals[BUCKETS[b].label] = 0;
    counts[BUCKETS[b].label] = 0;
  }
  var rows = [];
  for (var i = 0; i < invoices.length; i++) {
    var inv = invoices[i];
    if (inv.status === 'paid') continue;
    var owed = inv.totalCents - inv.paidCents;
    var late = daysBetween(parseISODate(inv.dueDate), asOf);
    var label = bucketFor(late);
    totals[label] += owed;
    counts[label] += 1;
    rows.push({ number: inv.number, owed: owed, daysLate: late < 0 ? 0 : late, bucket: label });
  }
  return { asOf: asOfStr, totals: totals, counts: counts, rows: rows };
}

export function renderAging(report, currency) {
  var lines = [];
  lines.push('Aging as of ' + report.asOf);
  for (var i = 0; i < BUCKETS.length; i++) {
    var l = BUCKETS[i].label;
    lines.push(
      padRight(l, 10) + padLeft(report.counts[l], 4) + padLeft(formatMoney(report.totals[l], currency), 16)
    );
  }
  return lines.join('\n');
}

export function overdueInvoices(invoices, asOfStr) {
  var asOf = parseISODate(asOfStr);
  var out = [];
  for (var i = 0; i < invoices.length; i++) {
    var inv = invoices[i];
    if (inv.status !== 'paid' && daysBetween(parseISODate(inv.dueDate), asOf) > 0) {
      out.push(inv.number);
    }
  }
  return out;
}
