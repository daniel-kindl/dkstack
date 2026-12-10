import { parseTimestamp } from "./dates.mjs";

const REQUIRED = ["id", "customer", "country", "currency", "amountMinor", "createdAt"];

export function loadOrders(rows) {
  return rows.map((row) => {
    for (const key of REQUIRED) {
      if (row[key] === undefined) {
        throw new Error(`order ${row.id ?? "?"} has no ${key}`);
      }
    }
    if (!Number.isInteger(row.amountMinor)) {
      throw new Error(`order ${row.id} has a non integer amount`);
    }
    return {
      id: row.id,
      customer: row.customer,
      country: row.country,
      currency: row.currency,
      amountMinor: row.amountMinor,
      createdAt: parseTimestamp(row.createdAt),
    };
  });
}

export function byCountry(orders, country) {
  return orders.filter((order) => order.country === country);
}
