export function price(cents, percent) {
  return Math.max(1, Math.round(cents * (100 - percent) / 100));
}
