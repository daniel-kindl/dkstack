// Format an integer number of cents as a US dollar price, for example 150 -> "$1.50".
export function formatCents(cents) {
  if (!Number.isInteger(cents)) throw new TypeError("cents must be an integer");
  const dollars = Math.trunc(cents / 100);
  const rest = String(Math.abs(cents % 100)).padStart(2, "0");
  return `$${dollars}.${rest}`;
}
