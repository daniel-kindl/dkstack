import test from "node:test";
import assert from "node:assert/strict";
import { toEur, supportedCurrencies } from "../src/currency.mjs";

test("EUR amounts are unchanged", () => {
  assert.equal(toEur(1999, "EUR"), 1999);
});

test("converts with the static rate", () => {
  assert.equal(toEur(10000, "USD"), 9200);
  assert.equal(toEur(5000, "PLN"), 1150);
});

test("a refund is the exact opposite of the sale", () => {
  assert.equal(toEur(-1250, "SEK"), -toEur(1250, "SEK"));
  assert.equal(toEur(125, "CHF"), 130);
  assert.equal(toEur(-125, "CHF"), -130);
});

test("unknown currency throws", () => {
  assert.throws(() => toEur(100, "XXX"), /unknown currency/);
});

test("lists the supported currencies", () => {
  assert.ok(supportedCurrencies().includes("SEK"));
});
