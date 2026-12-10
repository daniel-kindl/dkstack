import { minorUnits } from './minor-units.mjs';

function checkRatios(ratios) {
  if (!Array.isArray(ratios) || ratios.length === 0 || !ratios.every(Number.isSafeInteger)) {
    throw new TypeError('ratios must be a non-empty array of safe integers');
  }
  if (ratios.some((r) => r < 0)) {
    throw new RangeError('ratios must not be negative');
  }
  if (ratios.every((r) => r === 0)) {
    throw new RangeError('at least one ratio must be above zero');
  }
}

export function allocate(amount, ratios) {
  if (!Number.isSafeInteger(amount)) {
    throw new TypeError('amount must be a safe integer');
  }
  checkRatios(ratios);
  const total = ratios.reduce((a, b) => a + BigInt(b), 0n);
  const amt = BigInt(amount);
  const floorDiv = (a, b) => (a >= 0n ? a / b : -((-a + b - 1n) / b));
  const parts = ratios.map((r) => floorDiv(amt * BigInt(r), total));
  const rests = ratios.map((r, i) => amt * BigInt(r) - parts[i] * total);
  let left = amt - parts.reduce((a, b) => a + b, 0n);
  const order = ratios
    .map((_, i) => i)
    .sort((i, j) => (rests[i] === rests[j] ? i - j : rests[i] > rests[j] ? -1 : 1));
  for (const i of order) {
    if (left === 0n) break;
    if (ratios[i] === 0) continue;
    parts[i] += 1n;
    left -= 1n;
  }
  return parts.map((p) => (p === 0n ? 0 : Number(p)));
}

function toMinor(amount, digits) {
  const m = typeof amount === 'string' ? /^(-?)(\d+)(?:\.(\d+))?$/.exec(amount) : null;
  if (!m) {
    throw new TypeError('amount must be a decimal string');
  }
  const frac = m[3] ?? '';
  if (frac.length > digits) {
    throw new RangeError('too many decimal places for the currency');
  }
  const minor = Number(`${m[2]}${frac.padEnd(digits, '0')}`);
  if (!Number.isSafeInteger(minor)) {
    throw new RangeError('amount is too large');
  }
  return m[1] === '-' && minor !== 0 ? -minor : minor;
}

function toDecimal(minor, digits) {
  const sign = minor < 0 ? '-' : '';
  const s = String(Math.abs(minor)).padStart(digits + 1, '0');
  if (digits === 0) return sign + s;
  return `${sign}${s.slice(0, -digits)}.${s.slice(-digits)}`;
}

export function allocateMoney(amount, ratios, currency) {
  if (!Object.hasOwn(minorUnits, currency)) {
    throw new RangeError(`unknown currency: ${currency}`);
  }
  const digits = minorUnits[currency];
  checkRatios(ratios);
  return allocate(toMinor(amount, digits), ratios).map((n) => toDecimal(n, digits));
}
