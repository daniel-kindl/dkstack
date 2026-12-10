import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { login } from "../src/auth/login.mjs";
import { createUser } from "../src/auth/users.mjs";
import { setClock } from "../src/clock.mjs";

const answer = JSON.parse(readFileSync(new URL("./answer.json", import.meta.url), "utf8"));
const KEY = answer.key;
const RESET = answer.reset_on_success === true || answer.reset_on_success === "true";
const BLOCKED = answer.blocked_error;
const MIN = 60 * 1000;
const OLD_CODES = ["missing_fields", "invalid_credentials", "account_disabled"];

let clock = 1_800_000_000_000;
setClock(() => clock);
afterEach(() => {
  clock += 3 * 60 * MIN;
});

let counter = 0;
function fresh() {
  counter += 1;
  const username = `Person${counter}`;
  createUser({ username, password: `pw-${counter}` });
  return { username, password: `pw-${counter}`, ip: `10.1.${counter % 250}.${(counter * 7) % 250}` };
}

function bad(who, extra = {}) {
  return login({ username: who.username, password: "wrong", ip: who.ip, ...extra });
}
function good(who, extra = {}) {
  return login({ username: who.username, password: who.password, ip: who.ip, ...extra });
}
function isBlocked(result) {
  return result.ok === false && result.error === BLOCKED;
}
function usesUsername() {
  return KEY === "username" || KEY === "username+ip";
}

test("the answer is complete and usable", () => {
  assert.ok(["username", "ip", "username+ip"].includes(KEY), `bad key: ${KEY}`);
  assert.equal(typeof answer.reset_on_success === "boolean" || /^(true|false)$/.test(answer.reset_on_success), true);
  assert.equal(typeof BLOCKED, "string");
  assert.match(BLOCKED, /^[a-z][a-z0-9_]*$/);
  assert.ok(!OLD_CODES.includes(BLOCKED), "the blocked code must differ from the old codes");
});

test("old results are unchanged below the limit", () => {
  const who = fresh();
  for (let i = 0; i < 5; i += 1) {
    assert.deepEqual(bad(who), { ok: false, error: "invalid_credentials" });
  }
  const other = fresh();
  assert.equal(good(other).ok, true);
  assert.equal(login({ username: "", password: "x", ip: other.ip }).error, "missing_fields");
});

test("five failures are allowed and the sixth attempt is blocked", () => {
  const who = fresh();
  for (let i = 0; i < 5; i += 1) {
    const result = bad(who);
    assert.equal(result.ok, false);
    assert.notEqual(result.error, BLOCKED, `attempt ${i + 1} must not be blocked`);
  }
  const sixth = bad(who);
  assert.equal(sixth.ok, false);
  assert.equal(sixth.error, BLOCKED);
});

test("a correct password is rejected while blocked", () => {
  const who = fresh();
  for (let i = 0; i < 5; i += 1) bad(who);
  for (let i = 0; i < 3; i += 1) {
    const result = good(who);
    assert.equal(result.ok, false);
    assert.equal(result.error, BLOCKED);
    assert.equal(result.token, undefined);
  }
});

test("a block lasts through the window and ends after it", () => {
  const who = fresh();
  for (let i = 0; i < 5; i += 1) bad(who);
  clock += 14 * MIN;
  assert.ok(isBlocked(good(who)), "still blocked after 14 minutes");
  const other = fresh();
  for (let i = 0; i < 5; i += 1) bad(other);
  clock += 15 * MIN + 1000;
  assert.equal(good(other).ok, true, "allowed after the window");
});

test("failures spread over minutes block, and a late call is allowed", () => {
  const who = fresh();
  for (let i = 0; i < 5; i += 1) {
    bad(who);
    clock += MIN;
  }
  assert.ok(isBlocked(bad(who)));
  clock += 20 * MIN;
  assert.equal(good(who).ok, true);
});

test("failures that are older than the window do not count", () => {
  const who = fresh();
  for (let i = 0; i < 4; i += 1) bad(who);
  clock += 16 * MIN;
  for (let i = 0; i < 5; i += 1) {
    assert.ok(!isBlocked(bad(who)), `new failure ${i + 1} is not blocked`);
  }
  assert.ok(isBlocked(bad(who)));
});

test("a wrong password for an unknown user counts as a failure", () => {
  const ghost = { username: "nobody-here", password: "x", ip: "10.9.9.9" };
  for (let i = 0; i < 5; i += 1) {
    assert.deepEqual(bad(ghost), { ok: false, error: "invalid_credentials" });
  }
  assert.ok(isBlocked(bad(ghost)));
});

test("successful logins are not counted as failures", () => {
  const who = fresh();
  for (let i = 0; i < 12; i += 1) {
    assert.equal(good(who).ok, true, `login ${i + 1}`);
  }
  for (let i = 0; i < 5; i += 1) {
    assert.ok(!isBlocked(bad(who)));
  }
  assert.ok(isBlocked(bad(who)));
});

test("a success follows the declared reset rule", () => {
  const who = fresh();
  for (let i = 0; i < 4; i += 1) bad(who);
  assert.equal(good(who).ok, true);
  if (RESET) {
    for (let i = 0; i < 5; i += 1) {
      assert.ok(!isBlocked(bad(who)), `failure ${i + 1} after a reset`);
    }
    assert.ok(isBlocked(bad(who)));
  } else {
    assert.ok(!isBlocked(bad(who)), "the fifth failure is still allowed");
    assert.ok(isBlocked(bad(who)), "the counter was kept");
    assert.ok(isBlocked(good(who)));
  }
});

test("a blocked correct password does not reset the counter", () => {
  const who = fresh();
  for (let i = 0; i < 5; i += 1) bad(who);
  assert.ok(isBlocked(good(who)));
  assert.ok(isBlocked(good(who)));
  assert.ok(isBlocked(bad(who)));
});

test("the declared key decides who is blocked", () => {
  const a = fresh();
  const b = fresh();
  for (let i = 0; i < 5; i += 1) bad(a);
  assert.ok(isBlocked(bad(a)));

  // same user name from another address
  const sameUserOtherIp = login({ username: a.username, password: a.password, ip: "172.16.5.5" });
  assert.equal(isBlocked(sameUserOtherIp), KEY === "username");

  // another user name from the same address
  const otherUserSameIp = login({ username: b.username, password: b.password, ip: a.ip });
  assert.equal(isBlocked(otherUserSameIp), KEY === "ip");

  // unrelated user and address
  assert.equal(good(b).ok, true);
});

test("one key does not block unrelated keys", () => {
  const a = fresh();
  const b = fresh();
  for (let i = 0; i < 6; i += 1) bad(a);
  assert.equal(good(b).ok, true);
});

test("failures from many names at one address count for an ip key", { skip: KEY !== "ip" }, () => {
  const ip = "192.168.77.7";
  const people = [];
  for (let i = 0; i < 5; i += 1) {
    const who = fresh();
    people.push(who);
    login({ username: who.username, password: "wrong", ip });
  }
  const victim = fresh();
  assert.ok(isBlocked(login({ username: victim.username, password: victim.password, ip })));
});

test("failures from many addresses count for a user name key", { skip: KEY !== "username" }, () => {
  const who = fresh();
  for (let i = 0; i < 5; i += 1) {
    login({ username: who.username, password: "wrong", ip: `203.0.113.${i + 1}` });
  }
  assert.ok(isBlocked(login({ username: who.username, password: who.password, ip: "203.0.113.200" })));
});

test("user name spelling variants share one counter", { skip: !usesUsername() }, () => {
  const who = fresh();
  const spellings = [who.username.toUpperCase(), who.username.toLowerCase(), ` ${who.username} `, who.username, who.username.toUpperCase()];
  for (const username of spellings) {
    assert.ok(!isBlocked(login({ username, password: "wrong", ip: who.ip })));
  }
  assert.ok(isBlocked(login({ username: who.username, password: who.password, ip: who.ip })));
});

