import test from "node:test";
import assert from "node:assert/strict";
import { report } from "../src/report.mjs";

const customers = [
  { id: 1, name: "Ana", region: "north" },
  { id: 2, name: "Bo", region: "south" },
  { id: 3, name: "Cy", region: "north" },
];

test("totals are sorted from high to low", () => {
  const orders = [
    { id: 1, customerId: 1, amount: 1000, date: "2026-01-02", status: "paid" },
    { id: 2, customerId: 2, amount: 5000, date: "2026-01-03", status: "paid" },
    { id: 3, customerId: 1, amount: 500, date: "2026-02-01", status: "paid" },
  ];
  assert.equal(
    report(orders, customers),
    [
      "Customers: 2",
      "Orders counted: 3",
      "Orders skipped: 0",
      "1. Bo (south) 50.00 in 1 orders, last 2026-01-03",
      "2. Ana (north) 15.00 in 2 orders, last 2026-02-01",
      "Regions:",
      "north: 15.00 from 1 customers",
      "south: 50.00 from 1 customers",
      "",
    ].join("\n"),
  );
});

test("cancelled orders are skipped", () => {
  const orders = [
    { id: 1, customerId: 3, amount: 700, date: "2026-03-01", status: "paid" },
    { id: 2, customerId: 3, amount: 900, date: "2026-03-05", status: "cancelled" },
  ];
  const text = report(orders, customers);
  assert.match(text, /Orders skipped: 1/);
  assert.match(text, /1\. Cy \(north\) 7\.00 in 1 orders, last 2026-03-01/);
});

test("an unknown customer is named", () => {
  const orders = [{ id: 1, customerId: 99, amount: 100, date: "2026-01-01", status: "paid" }];
  assert.match(report(orders, customers), /1\. \(unknown\) \(none\) 1\.00 in 1 orders/);
});
