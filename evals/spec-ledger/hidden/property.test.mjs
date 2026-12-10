import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allocate, allocateMoney } from '../src/allocate.mjs';
import { minorUnits } from '../src/minor-units.mjs';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Independent model of the specification with BigInt.
function model(amount, ratios) {
  const neg = amount < 0;
  const a = BigInt(neg ? -amount : amount);
  const w = ratios.map(BigInt);
  const total = w.reduce((x, y) => x + y, 0n);
  const exact = w.map((x) => (a * x) / total);
  const rem = w.map((x) => (a * x) % total);
  let left = a - exact.reduce((x, y) => x + y, 0n);
  const idx = w.map((_, i) => i);
  while (left > 0n) {
    let best = -1;
    for (const i of idx) {
      if (rem[i] < 0n) continue;
      if (best === -1 || rem[i] > rem[best]) best = i;
    }
    exact[best] += 1n;
    rem[best] = -1n;
    left -= 1n;
  }
  return exact.map((x) => (neg && x !== 0n ? -Number(x) : Number(x)));
}

function pick(r, n) {
  return Math.floor(r() * n);
}

function randomCase(r, mode) {
  const len = 1 + pick(r, 8);
  const maxRatio = mode === 'tiny' ? 3 : mode === 'big' ? 1e12 : 40;
  const ratios = Array.from({ length: len }, () => (r() < 0.2 ? 0 : 1 + pick(r, maxRatio)));
  if (ratios.every((x) => x === 0)) ratios[pick(r, len)] = 1;
  const maxAmount = mode === 'tiny' ? 30 : mode === 'big' ? Number.MAX_SAFE_INTEGER : 100000;
  let amount = Math.floor(r() * maxAmount);
  if (r() < 0.5) amount = -amount;
  amount = amount || 0;
  return { amount, ratios };
}

for (const mode of ['tiny', 'normal', 'big']) {
  test(`property: ${mode} random cases`, () => {
    const r = rng(20260101 + mode.length);
    for (let n = 0; n < 1500; n++) {
      const { amount, ratios } = randomCase(r, mode);
      const frozen = Object.freeze([...ratios]);
      const out = allocate(amount, frozen);
      const label = `allocate(${amount}, [${ratios}])`;
      assert.equal(out.length, ratios.length, label);
      assert.ok(out.every(Number.isSafeInteger), label);
      assert.equal(out.reduce((a, b) => a + b, 0), amount, `${label} sum`);
      out.forEach((x, i) => {
        assert.ok(!Object.is(x, -0), `${label} negative zero`);
        if (ratios[i] === 0) assert.equal(x, 0, `${label} zero ratio`);
      });
      assert.deepEqual(out, model(amount, ratios), label);
      const mirror = allocate(-amount || 0, frozen);
      assert.deepEqual(mirror, out.map((x) => (x === 0 ? 0 : -x)), `${label} symmetry`);
    }
  });
}

test('property: allocateMoney agrees with allocate for every currency', () => {
  const r = rng(77);
  const codes = Object.keys(minorUnits);
  for (let n = 0; n < 800; n++) {
    const code = codes[pick(r, codes.length)];
    const digits = minorUnits[code];
    const { amount, ratios } = randomCase(r, n % 2 ? 'tiny' : 'normal');
    const abs = String(Math.abs(amount)).padStart(digits + 1, '0');
    const text = (amount < 0 ? '-' : '') + (digits === 0 ? abs : `${abs.slice(0, -digits)}.${abs.slice(-digits)}`);
    const out = allocateMoney(text, ratios, code);
    const expected = model(amount, ratios).map((x) => {
      const s = String(Math.abs(x)).padStart(digits + 1, '0');
      const body = digits === 0 ? s : `${s.slice(0, -digits)}.${s.slice(-digits)}`;
      return (x < 0 ? '-' : '') + body;
    });
    assert.deepEqual(out, expected, `${code} ${text} [${ratios}]`);
  }
});
