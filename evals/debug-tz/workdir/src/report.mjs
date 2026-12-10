import { dayKey } from "./dates.mjs";
import { toEur } from "./currency.mjs";

// Total in EUR minor units for each day, sorted by day.
export function dailyTotals(orders) {
  const totals = new Map();
  for (const order of orders) {
    const key = dayKey(order.createdAt);
    const value = toEur(order.amountMinor, order.currency);
    totals.set(key, (totals.get(key) ?? 0) + value);
  }
  return [...totals.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([day, totalMinor]) => ({ day, totalMinor, orders: 0 }))
    .map((row) => ({
      ...row,
      orders: orders.filter((o) => dayKey(o.createdAt) === row.day).length,
    }));
}

export function grandTotal(rows) {
  return rows.reduce((sum, row) => sum + row.totalMinor, 0);
}
