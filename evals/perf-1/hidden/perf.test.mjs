import test from "node:test";
import assert from "node:assert/strict";
import { report } from "../src/report.mjs";
import { makeData } from "./data.mjs";

const LIMIT_MS = 2000;

test("100000 orders and 50000 customers finish in time", () => {
  const { orders, customers } = makeData(2026, 100000, 50000, { manyNames: true });
  const start = performance.now();
  const text = report(orders, customers);
  const ms = performance.now() - start;
  assert.ok(text.startsWith("Customers: "));
  assert.ok(ms < LIMIT_MS, `took ${Math.round(ms)} ms, limit ${LIMIT_MS} ms`);
});
