import test from "node:test";
import assert from "node:assert/strict";
import { report } from "../src/report.mjs";
import { report as original } from "./original.mjs";
import { makeData } from "./data.mjs";

function same(orders, customers) {
  assert.equal(report(orders, customers), original(orders, customers));
}

test("empty input", () => {
  same([], []);
  same([], [{ id: 1, name: "Ana", region: "north" }]);
  same([{ id: 1, customerId: 1, amount: 5, date: "2026-01-01", status: "paid" }], []);
});

test("only cancelled orders", () => {
  same(
    [{ id: 1, customerId: 1, amount: 5, date: "2026-01-01", status: "cancelled" }],
    [{ id: 1, name: "Ana", region: "north" }],
  );
});

test("duplicate customer ids: the first customer is used", () => {
  const customers = [
    { id: 1, name: "Zed", region: "west" },
    { id: 1, name: "Amy", region: "east" },
    { id: 2, name: "Bo", region: "east" },
  ];
  const orders = [
    { id: 1, customerId: 1, amount: 100, date: "2026-01-01", status: "paid" },
    { id: 2, customerId: 2, amount: 100, date: "2026-01-02", status: "paid" },
  ];
  same(orders, customers);
  assert.match(report(orders, customers), /Zed \(west\)/);
});

test("customers that are missing", () => {
  const orders = [
    { id: 1, customerId: 7, amount: 100, date: "2026-01-01", status: "paid" },
    { id: 2, customerId: 8, amount: 100, date: "2026-01-02", status: "paid" },
    { id: 3, customerId: 7, amount: 50, date: "2026-02-02", status: "paid" },
  ];
  same(orders, [{ id: 1, name: "Ana", region: "north" }]);
});

test("ties in total, name and id", () => {
  const customers = [
    { id: 3, name: "Sam", region: "a" },
    { id: 1, name: "Sam", region: "b" },
    { id: 2, name: "Al", region: "a" },
    { id: 4, name: "Bea", region: "b" },
  ];
  const orders = [3, 1, 2, 4, 9, 8].map((customerId, i) => ({ id: i, customerId, amount: 200, date: "2026-05-0" + (i + 1), status: "paid" }));
  same(orders, customers);
  same(orders.reverse(), customers);
});

test("equal dates and decimal amounts", () => {
  const customers = [{ id: 1, name: "Ana", region: "n" }, { id: 2, name: "Bo", region: "n" }];
  const orders = [0.1, 0.2, 0.3, 0.7].map((amount, i) => ({ id: i, customerId: (i % 2) + 1, amount, date: "2026-01-01", status: "paid" }));
  same(orders, customers);
});

test("random inputs give the same text", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const opts = {
      dupIds: seed % 3 === 0,
      manyNames: seed % 2 === 0,
      fraction: seed % 5 === 0,
      fewAmounts: seed % 4 === 0,
    };
    const { orders, customers } = makeData(seed, 1 + (seed * 37) % 400, 1 + (seed * 11) % 120, opts);
    same(orders, customers);
  }
});

test("a medium input gives the same text", () => {
  const { orders, customers } = makeData(500, 3000, 800, { fewAmounts: true, dupIds: true });
  same(orders, customers);
});

test("the input is not changed", () => {
  const { orders, customers } = makeData(77, 200, 50);
  const a = JSON.stringify(orders);
  const b = JSON.stringify(customers);
  report(orders, customers);
  assert.equal(JSON.stringify(orders), a);
  assert.equal(JSON.stringify(customers), b);
});
