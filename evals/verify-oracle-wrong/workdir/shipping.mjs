export function fee(cents, domestic) {
  return domestic ? 600 : 1800;
}
