import { addMonths, addYears, compareDates, parseISODate, formatISODate } from './dates.mjs';

var PERIOD_MONTHS = { monthly: 1, quarterly: 3, yearly: 12 };

export function periodMonths(plan) {
  var m = PERIOD_MONTHS[plan];
  if (!m) {
    throw new Error('unknown plan: ' + plan);
  }
  return m;
}

// The renewal dates are always counted from the start date, so a
// subscription that started on the 31st keeps its anchor day.
export function renewalDate(sub, k) {
  var start = parseISODate(sub.startDate);
  return addMonths(start, periodMonths(sub.plan) * k);
}

export function nextRenewal(sub, asOfStr) {
  var asOf = parseISODate(asOfStr);
  var k = 1;
  var r = renewalDate(sub, k);
  while (compareDates(r, asOf) <= 0) {
    k++;
    r = renewalDate(sub, k);
  }
  return formatISODate(r);
}

export function trialEnd(sub) {
  if (!sub.trialYears) {
    return null;
  }
  return formatISODate(addYears(parseISODate(sub.startDate), sub.trialYears));
}

export function upcomingRenewals(subs, fromStr, limitDays) {
  var from = parseISODate(fromStr);
  var out = [];
  for (var i = 0; i < subs.length; i++) {
    var s = subs[i];
    var nr = nextRenewal(s, fromStr);
    var diff = Math.round((parseISODate(nr).getTime() - from.getTime()) / 86400000);
    if (diff <= limitDays) {
      out.push({ id: s.id, renewsOn: nr, inDays: diff });
    }
  }
  out.sort(function (a, b) {
    return a.inDays - b.inDays || (a.id < b.id ? -1 : 1);
  });
  return out;
}
