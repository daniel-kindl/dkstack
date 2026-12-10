import test from "node:test";
import assert from "node:assert/strict";
import { toCsv } from "../src/csv.mjs";

test("writes a header and one line for each day", () => {
  const csv = toCsv([
    { day: "2026-03-14", orders: 2, totalMinor: 150050 },
    { day: "2026-03-15", orders: 1, totalMinor: -705 },
  ]);
  assert.equal(csv, "date,orders,total_eur\n2026-03-14,2,1500.50\n2026-03-15,1,-7.05\n");
});

test("an empty report has only the header", () => {
  assert.equal(toCsv([]), "date,orders,total_eur\n");
});
