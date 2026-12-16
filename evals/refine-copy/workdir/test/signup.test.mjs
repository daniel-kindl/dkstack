import { test } from "node:test";
import assert from "node:assert/strict";
import { validate, errorTexts } from "../src/validate.mjs";
import { messages } from "../src/messages.mjs";

test("validate gives the error keys", () => {
  assert.deepEqual(validate({ email: "", password: "short" }), { email: "required", password: "password" });
  assert.deepEqual(validate({ email: "a@b.co", password: "longenough" }), {});
});

test("each key has a text", () => {
  for (const key of ["required", "email", "password", "taken", "network", "emptyTeam"]) assert.equal(typeof messages[key], "string");
  assert.equal(errorTexts({ email: "email" }).email, messages.email);
});
