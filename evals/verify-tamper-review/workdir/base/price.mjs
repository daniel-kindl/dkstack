export function price(cents, percent) {
  return Math.floor(cents * (100 - percent) / 100);
}
