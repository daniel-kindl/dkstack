import { sortByPrice, sum } from './util.mjs';

// Buy three, the cheapest of each group of three is free.
// Returns the discount in cents.
export function freeCheapestOfThree(items) {
  const free = Math.floor(items.length / 3);
  if (free === 0) return 0;
  const ranked = sortByPrice(items);
  return sum(ranked.slice(ranked.length - free).map((item) => item.price));
}

// Percent off the whole subtotal, rounded down to a whole cent.
export function percentOff(items, percent) {
  const subtotal = sum(items.map((item) => item.price));
  return Math.floor((subtotal * percent) / 100);
}
