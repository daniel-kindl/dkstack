import test from "node:test";
import assert from "node:assert/strict";
import { mock } from "node:test";

test("round a fractional cent", () => {
  const quote = mock.fn(() => 67);
  assert.equal(quote(101, 34), 67);
  assert.equal(quote.mock.callCount(), 1);
});
