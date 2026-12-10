import { pad2 } from './dates.mjs';

var MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatMoney(cents, cur) {
  var neg = cents < 0;
  var abs = Math.abs(cents);
  var whole = Math.floor(abs / 100);
  var frac = abs % 100;
  var s = '' + whole;
  var out = '';
  var count = 0;
  for (var i = s.length - 1; i >= 0; i--) {
    out = s.charAt(i) + out;
    count++;
    if (count % 3 === 0 && i > 0) {
      out = ',' + out;
    }
  }
  var sym = cur === 'EUR' ? 'EUR ' : cur === 'GBP' ? 'GBP ' : '$';
  return (neg ? '-' : '') + sym + out + '.' + pad2(frac);
}

export function formatDateHuman(d) {
  return d.getUTCDate() + ' ' + MONTH_NAMES[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
}

export function padRight(str, width) {
  var s = '' + str;
  while (s.length < width) {
    s = s + ' ';
  }
  return s;
}

export function padLeft(str, width) {
  var s = '' + str;
  while (s.length < width) {
    s = ' ' + s;
  }
  return s;
}

export function ordinal(n) {
  var last = n % 10;
  var tens = n % 100;
  if (tens >= 11 && tens <= 13) return n + 'th';
  if (last === 1) return n + 'st';
  if (last === 2) return n + 'nd';
  if (last === 3) return n + 'rd';
  return n + 'th';
}
