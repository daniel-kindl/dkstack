import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { login } from "../src/auth/login.mjs";
import { createUser, setDisabled, resetUsers } from "../src/auth/users.mjs";
import { getSession } from "../src/auth/session.mjs";
import { setClock, resetClock } from "../src/clock.mjs";

let t = 1_700_000_000_000;

beforeEach(() => {
  resetUsers();
  setClock(() => t);
  createUser({ username: "dana", password: "correct horse" });
});

afterEach(() => resetClock());

test("a correct password gives a session", () => {
  const result = login({ username: "dana", password: "correct horse" });
  assert.equal(result.ok, true);
  assert.equal(result.user.username, "dana");
  assert.equal(getSession(result.token).username, "dana");
});

test("the user name is not case sensitive", () => {
  assert.equal(login({ username: " DANA ", password: "correct horse" }).ok, true);
});

test("a wrong password is rejected", () => {
  assert.deepEqual(login({ username: "dana", password: "nope" }), {
    ok: false,
    error: "invalid_credentials",
  });
});

test("an unknown user gets the same error as a wrong password", () => {
  assert.deepEqual(login({ username: "ghost", password: "x" }), {
    ok: false,
    error: "invalid_credentials",
  });
});

test("empty fields are rejected", () => {
  assert.equal(login({ username: "", password: "x" }).error, "missing_fields");
  assert.equal(login({ username: "dana" }).error, "missing_fields");
});

test("a disabled account cannot log in", () => {
  setDisabled("dana", true);
  assert.equal(login({ username: "dana", password: "correct horse" }).error, "account_disabled");
});

test("a session ends after its time to live", () => {
  const { token } = login({ username: "dana", password: "correct horse" });
  t += 8 * 60 * 60 * 1000;
  assert.equal(getSession(token), null);
});
