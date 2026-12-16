export function fee(cents, domestic) {
  if (domestic && cents >= 5000) return 0;
  return domestic ? 600 : 1800;
}
