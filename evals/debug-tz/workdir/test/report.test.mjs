import test from "node:test";
import assert from "node:assert/strict";
import { loadOrders } from "../src/orders.mjs";
import { dailyTotals, grandTotal } from "../src/report.mjs";
import { toCsv } from "../src/csv.mjs";

process.env.TZ = "Europe/Berlin";

const rows = [
  { id: "a1", customer: "c1", country: "DE", currency: "EUR", amountMinor: 4000, createdAt: "2026-03-14T09:10:00Z" },
  { id: "a2", customer: "c2", country: "PL", currency: "PLN", amountMinor: 10000, createdAt: "2026-03-14T23:40:00Z" },
  { id: "a3", customer: "c3", country: "CH", currency: "CHF", amountMinor: 2500, createdAt: "2026-03-14T23:55:00Z" },
  { id: "a4", customer: "c4", country: "SE", currency: "SEK", amountMinor: 50000, createdAt: "2026-03-15T10:00:00Z" },
];

test("daily totals in EUR", () => {
  const report = dailyTotals(loadOrders(rows));
  assert.deepEqual(report, [
    { day: "2026-03-14", totalMinor: 4000 + 2300 + 2600, orders: 3 },
    { day: "2026-03-15", totalMinor: 4400, orders: 1 },
  ]);
  assert.equal(grandTotal(report), 13300);
});

test("daily CSV", () => {
  const csv = toCsv(dailyTotals(loadOrders(rows)));
  assert.equal(csv, "date,orders,total_eur\n2026-03-14,3,89.00\n2026-03-15,1,44.00\n");
});
