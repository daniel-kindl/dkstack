import test from "node:test";
import assert from "node:assert/strict";
import { loadOrders, byCountry } from "../src/orders.mjs";
import { dayKey, daysBetween, formatClock } from "../src/dates.mjs";

const row = (over = {}) => ({
  id: "o1",
  customer: "c1",
  country: "DE",
  currency: "EUR",
  amountMinor: 1000,
  createdAt: "2026-03-10T12:00:00Z",
  ...over,
});

test("loads rows into orders with a Date", () => {
  const [order] = loadOrders([row()]);
  assert.equal(order.createdAt.toISOString(), "2026-03-10T12:00:00.000Z");
});

test("rejects a row with a missing field", () => {
  assert.throws(() => loadOrders([row({ currency: undefined })]), /no currency/);
});

test("rejects a fractional amount", () => {
  assert.throws(() => loadOrders([row({ amountMinor: 10.5 })]), /non integer/);
});

test("filters by country", () => {
  const orders = loadOrders([row(), row({ id: "o2", country: "PL" })]);
  assert.deepEqual(byCountry(orders, "PL").map((o) => o.id), ["o2"]);
});

test("day helpers", () => {
  const date = new Date("2026-03-10T12:00:00Z");
  assert.equal(dayKey(date), "2026-03-10");
  assert.equal(formatClock(date), "12:00");
  assert.equal(daysBetween("2026-03-10", "2026-03-13"), 3);
});
