// Date helpers. All dates are handled in UTC so results do not depend on
// the time zone of the machine.

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const pad2 = (n) => String(n).padStart(2, '0');

export const isLeapYear = (year) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

export const daysInMonth = (year, month) => {
  // month is 0 based, like Date
  if (month === 1 && isLeapYear(year)) return 29;
  return MONTH_DAYS[month];
};

export const parseISODate = (str) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!m) throw new Error(`bad date: ${str}`);
  const y = Number.parseInt(m[1], 10);
  const mo = Number.parseInt(m[2], 10) - 1;
  const dd = Number.parseInt(m[3], 10);
  if (mo < 0 || mo > 11 || dd < 1 || dd > daysInMonth(y, mo)) {
    throw new Error(`bad date: ${str}`);
  }
  return new Date(Date.UTC(y, mo, dd));
};

export const formatISODate = (d) =>
  `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;

export const addDays = (d, n) => {
  const r = new Date(d.getTime());
  r.setUTCDate(r.getUTCDate() + n);
  return r;
};

export const addMonths = (d, n) => {
  const r = new Date(d.getTime());
  const day = r.getUTCDate();
  r.setUTCDate(1);
  r.setUTCMonth(r.getUTCMonth() + n);
  r.setUTCDate(Math.min(day, daysInMonth(r.getUTCFullYear(), r.getUTCMonth())));
  return r;
};

export const addYears = (d, n) => addMonths(d, n * 12);

export const daysBetween = (a, b) => {
  const ta = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate());
  const tb = Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate());
  return Math.round((tb - ta) / MS_PER_DAY);
};

export const startOfMonth = (d) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));

export const endOfMonth = (d) => {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  return new Date(Date.UTC(y, m, daysInMonth(y, m)));
};

export const isWeekend = (d) => [0, 6].includes(d.getUTCDay());

export const nextBusinessDay = (d) => {
  let r = addDays(d, 1);
  while (isWeekend(r)) r = addDays(r, 1);
  return r;
};

export const compareDates = (a, b) => Math.sign(a.getTime() - b.getTime());
