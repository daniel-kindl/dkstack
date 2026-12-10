import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPassword } from "../src/policy.mjs";

test("accepts a good password", () => {
  assert.deepEqual(checkPassword("Sunrise42"), { ok: true, errors: [] });
});

test("rejects a short password", () => {
  const result = checkPassword("Ab1");
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("too_short"));
});
