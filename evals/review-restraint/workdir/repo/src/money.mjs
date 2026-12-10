/**
 * Format an amount in cents as a decimal string.
 * @param {number} minor
 * @returns {string}
 */
export function formatMinor(minor) {
  const sign = minor < 0 ? "-" : "";
  const abs = Math.abs(minor);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}
