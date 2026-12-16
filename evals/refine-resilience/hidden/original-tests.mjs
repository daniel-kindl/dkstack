// A copy of workdir/test/card.test.mjs: the tests of the fixture still pass.
// The agent may add tests, but the behavior that they cover stays.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderCard } from "../src/card.mjs";

test("a card shows the name and links the email", () => {
  const html = renderCard({ name: "Ana Lima", email: "ana@example.com", photo: "/p/ana.jpg" });
  assert.match(html, /Ana Lima/);
  assert.match(html, /mailto:ana@example\.com/);
});
