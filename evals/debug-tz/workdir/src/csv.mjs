function formatMinor(minor) {
  const sign = minor < 0 ? "-" : "";
  const abs = Math.abs(minor);
  const whole = Math.floor(abs / 100);
  const cents = String(abs % 100).padStart(2, "0");
  return `${sign}${whole}.${cents}`;
}

function escapeField(value) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(rows) {
  const lines = ["date,orders,total_eur"];
  for (const row of rows) {
    lines.push([escapeField(row.day), row.orders, formatMinor(row.totalMinor)].join(","));
  }
  return lines.join("\n") + "\n";
}
