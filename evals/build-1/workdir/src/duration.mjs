// Parse a duration such as "90s" or "5m" and return the number of seconds.
export function parseDuration(text) {
  const match = /^(\d+)([sm])$/.exec(text);
  if (!match) throw new Error(`bad duration: ${text}`);
  const [, amount, unit] = match;
  return Number(amount) * (unit === "m" ? 60 : 1);
}
