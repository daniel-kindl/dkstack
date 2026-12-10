import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createUser, findUser, setDisabled, resetUsers } from "../src/auth/users.mjs";

beforeEach(() => resetUsers());

test("user names are stored in lower case without spaces", () => {
  createUser({ username: "  Alice ", password: "pw-1" });
  assert.equal(findUser("ALICE").username, "alice");
});

test("a user name can be used only once", () => {
  createUser({ username: "bob", password: "pw-1" });
  assert.throws(() => createUser({ username: "Bob", password: "pw-2" }), /user exists/);
});

test("setDisabled changes the user", () => {
  createUser({ username: "carol", password: "pw-1" });
  setDisabled("carol", true);
  assert.equal(findUser("carol").disabled, true);
});
