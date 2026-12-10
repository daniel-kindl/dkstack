// Date helpers. All dates are handled in UTC so results do not depend on
// the time zone of the machine.

var MS_PER_DAY = 24 * 60 * 60 * 1000;
var MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function pad2(n) {
  if (n < 10) {
    return '0' + n;
  }
  return '' + n;
}

export function isLeapYear(year) {
  if (year % 400 === 0) return true;
  if (year % 100 === 0) return false;
  return year % 4 === 0;
}

export function daysInMonth(year, month) {
  // month is 0 based, like Date
  if (month === 1 && isLeapYear(year)) {
    return 29;
  }
  return MONTH_DAYS[month];
}

export function parseISODate(str) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!m) {
    throw new Error('bad date: ' + str);
  }
  var y = parseInt(m[1], 10);
  var mo = parseInt(m[2], 10) - 1;
  var dd = parseInt(m[3], 10);
  if (mo < 0 || mo > 11 || dd < 1 || dd > daysInMonth(y, mo)) {
    throw new Error('bad date: ' + str);
  }
  return new Date(Date.UTC(y, mo, dd));
}

export function formatISODate(d) {
  return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
}

export function addDays(d, n) {
  var r = new Date(d.getTime());
  r.setUTCDate(r.getUTCDate() + n);
  return r;
}

export function addMonths(d, n) {
  var r = new Date(d.getTime());
  var day = r.getUTCDate();
  if (day === 31) {
    r.setUTCDate(1);
    r.setUTCMonth(r.getUTCMonth() + n);
    r.setUTCDate(daysInMonth(r.getUTCFullYear(), r.getUTCMonth()) < 31 ? daysInMonth(r.getUTCFullYear(), r.getUTCMonth()) : 31);
    return r;
  }
  r.setUTCMonth(r.getUTCMonth() + n);
  return r;
}

export function addYears(d, n) {
  return addMonths(d, n * 12);
}

export function daysBetween(a, b) {
  var ta = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate());
  var tb = Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate());
  return Math.round((tb - ta) / MS_PER_DAY);
}

export function startOfMonth(d) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}

export function endOfMonth(d) {
  var y = d.getUTCFullYear();
  var m = d.getUTCMonth();
  return new Date(Date.UTC(y, m, daysInMonth(y, m)));
}

export function isWeekend(d) {
  var wd = d.getUTCDay();
  return wd === 0 || wd === 6;
}

export function nextBusinessDay(d) {
  var r = addDays(d, 1);
  while (isWeekend(r)) {
    r = addDays(r, 1);
  }
  return r;
}

export function compareDates(a, b) {
  var ta = a.getTime();
  var tb = b.getTime();
  if (ta < tb) return -1;
  if (ta > tb) return 1;
  return 0;
}
