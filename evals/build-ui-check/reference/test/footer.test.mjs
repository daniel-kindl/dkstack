import { test } from "node:test";
import assert from "node:assert/strict";
import { renderFooter } from "../src/footer.mjs";

test("the footer shows the address and the year", () => {
  const html = renderFooter(2030);
  assert.match(html, /14 Linden Street/);
  assert.match(html, /2030/);
});

test("the footer has a newsletter form with a labeled email field", () => {
  const html = renderFooter();
  assert.match(html, /<label for="newsletter-email">/);
  assert.match(html, />Subscribe</);
});
