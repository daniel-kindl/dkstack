// Half-open intervals [start, end) of whole minutes, written as [start, end].
// An interval with start === end is empty. An interval with start > end is invalid.

function check(interval) {
  if (
    !Array.isArray(interval) ||
    interval.length !== 2 ||
    !Number.isFinite(interval[0]) ||
    !Number.isFinite(interval[1])
  ) {
    throw new TypeError("an interval is [start, end] with two numbers");
  }
  if (interval[0] > interval[1]) {
    throw new RangeError("the start of an interval is after its end");
  }
}

// Copies the intervals, drops the empty ones and sorts by start, then by end.
// The input list and its intervals are not changed.
export function normalize(list) {
  const out = [];
  for (const interval of list) {
    check(interval);
    if (interval[0] < interval[1]) {
      out.push([interval[0], interval[1]]);
    }
  }
  out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return out;
}

// Joins intervals that overlap or touch: [1, 2) and [2, 3) become [1, 3).
// The result is sorted and no two intervals of it touch.
export function merge(list) {
  const out = [];
  for (const [start, end] of normalize(list)) {
    const last = out[out.length - 1];
    if (last && start <= last[1]) {
      if (end > last[1]) {
        last[1] = end;
      }
    } else {
      out.push([start, end]);
    }
  }
  return out;
}

// True when the two intervals share at least one minute.
// Intervals that only touch do not overlap. An empty interval overlaps nothing.
export function overlaps(a, b) {
  check(a);
  check(b);
  if (a[0] === a[1] || b[0] === b[1]) {
    return false;
  }
  return a[0] < b[1] && b[0] < a[1];
}

// The minutes of base that are not in cuts.
// The result is sorted, has no empty interval and no two intervals that touch.
export function subtract(base, cuts) {
  const cutList = merge(cuts);
  const out = [];
  for (const [start, end] of normalize(base)) {
    let cursor = start;
    for (const [cutStart, cutEnd] of cutList) {
      if (cutEnd <= cursor) {
        continue;
      }
      if (cutStart >= end) {
        break;
      }
      if (cutStart > cursor) {
        out.push([cursor, cutStart]);
      }
      cursor = Math.max(cursor, cutEnd);
      if (cursor >= end) {
        break;
      }
    }
    if (cursor < end) {
      out.push([cursor, end]);
    }
  }
  return out;
}
