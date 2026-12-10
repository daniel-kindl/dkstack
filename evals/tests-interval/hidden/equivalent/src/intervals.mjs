// Equivalent rewrite of src/intervals.mjs: same documented behavior, other code.

function check(interval) {
  if (!Array.isArray(interval) || interval.length !== 2 || !interval.every(Number.isFinite)) {
    throw new TypeError("an interval is [start, end] with two numbers");
  }
  const [start, end] = interval;
  if (end < start) throw new RangeError("the start of an interval is after its end");
}

export function normalize(list) {
  list.forEach(check);
  return list
    .filter(([s, e]) => e > s)
    .map(([s, e]) => [s, e])
    .sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
}

export function merge(list) {
  const out = [];
  for (const [s, e] of normalize(list)) {
    const n = out.length;
    if (n > 0 && s <= out[n - 1][1]) out[n - 1] = [out[n - 1][0], Math.max(out[n - 1][1], e)];
    else out.push([s, e]);
  }
  return out;
}

export function overlaps(a, b) {
  check(a);
  check(b);
  return Math.max(a[0], b[0]) < Math.min(a[1], b[1]);
}

export function subtract(base, cuts) {
  const c = merge(cuts);
  const out = [];
  for (const [s, e] of merge(base)) {
    let from = s;
    for (const [cs, ce] of c) {
      if (ce <= from || cs >= e) continue;
      if (cs > from) out.push([from, cs]);
      from = Math.max(from, ce);
    }
    if (from < e) out.push([from, e]);
  }
  return out;
}
