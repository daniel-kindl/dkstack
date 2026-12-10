// Small helpers shared by the pricing modules.

export function sortByPrice(items) {
  return [...items].sort((a, b) => b.price - a.price);
}

export function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}

export function money(cents) {
  return (cents / 100).toFixed(2);
}
