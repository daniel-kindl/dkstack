const pad = (n) => String(n).padStart(2, "0");

export function parseTimestamp(text) {
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`invalid timestamp: ${text}`);
  }
  return date;
}

// Calendar day of a date as YYYY-MM-DD. Used as the grouping key of reports.
export function dayKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatClock(date) {
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}

export function daysBetween(fromKey, toKey) {
  const from = Date.parse(`${fromKey}T00:00:00Z`);
  const to = Date.parse(`${toKey}T00:00:00Z`);
  return Math.round((to - from) / 86400000);
}
