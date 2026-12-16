export function price(cents, percent) {
  return Math.ceil(cents * (100 - percent) / 100);
}
