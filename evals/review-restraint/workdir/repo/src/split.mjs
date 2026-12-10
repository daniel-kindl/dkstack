// Split a total in cents into `parts` shares. The shares differ by at most one cent,
// the first shares get the extra cent, and the shares add up to the total.
export function splitEvenly(total, parts) {
  if (!Number.isSafeInteger(total) || total < 0) {
    throw new RangeError("total must be a non negative integer");
  }
  if (!Number.isInteger(parts) || parts < 1) {
    throw new RangeError("parts must be a positive integer");
  }
  const rest = total % parts;
  // Exact integer division. total / parts is a float and can round up near 2^53.
  const base = (total - rest) / parts;
  const shares = [];
  for (let i = 0; i < parts; i++) {
    shares.push(i < rest ? base + 1 : base);
  }
  return shares;
}
