import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPassword, DEFAULTS } from "../src/policy.mjs";

const errorsOf = (pw, opts) => checkPassword(pw, opts).errors;

test("result shape", () => {
  assert.deepEqual(checkPassword("Sunrise42"), { ok: true, errors: [] });
  assert.deepEqual(checkPassword("abc"), {
    ok: false,
    errors: ["too_short", "no_upper", "no_digit"],
  });
});

test("non-string input throws a TypeError", () => {
  for (const value of [undefined, null, 12345678, {}, ["Sunrise42"]]) {
    assert.throws(() => checkPassword(value), TypeError);
  }
});

test("defaults", () => {
  assert.deepEqual(DEFAULTS, {
    minLength: 8,
    maxLength: 64,
    maxRepeat: 3,
    requireUpper: true,
    requireDigit: true,
    requireSymbol: false,
  });
  assert.deepEqual(errorsOf("Abcdef1"), ["too_short"]);
  assert.deepEqual(errorsOf("Abcdefg1"), []);
  assert.deepEqual(errorsOf("abcdefg1"), ["no_upper"]);
  assert.deepEqual(errorsOf("Abcdefgh"), ["no_digit"]);
  assert.deepEqual(errorsOf("Abcdefg1"), []);
});

test("minimum length boundary", () => {
  assert.deepEqual(errorsOf("Abcdef1"), ["too_short"]);
  assert.deepEqual(errorsOf("Abcdefg1"), []);
  assert.deepEqual(errorsOf("Abc1", { minLength: 4 }), []);
  assert.deepEqual(errorsOf("Ab1", { minLength: 4 }), ["too_short"]);
});

test("maximum length boundary", () => {
  const at = "Ab1" + "cdefghij".repeat(7) + "k"; // 3 + 56 + 1 = 60
  const opts = { maxLength: at.length };
  assert.deepEqual(errorsOf(at, opts), []);
  assert.deepEqual(errorsOf(at + "m", opts), ["too_long"]);
  assert.deepEqual(errorsOf(at.slice(1), opts), ["no_upper"]);
  const long = "Ab1" + "xyzw".repeat(16); // 67 chars
  assert.deepEqual(errorsOf(long), ["too_long"]);
  const sixtyFour = ("Ab1" + "xyzw".repeat(16)).slice(0, 64);
  assert.deepEqual(errorsOf(sixtyFour), []);
  assert.deepEqual(errorsOf(sixtyFour + "x"), ["too_long"]);
});

test("whitespace of any kind is rejected", () => {
  assert.deepEqual(errorsOf("Abcd efg1"), ["whitespace"]);
  assert.deepEqual(errorsOf("Abcd\tefg1"), ["whitespace"]);
  assert.deepEqual(errorsOf("Abcd\nefg1"), ["whitespace"]);
  assert.deepEqual(errorsOf("Abcdefg1 "), ["whitespace"]);
});

test("upper case and digit rules can be switched off", () => {
  assert.deepEqual(errorsOf("abcdefg1", { requireUpper: false }), []);
  assert.deepEqual(errorsOf("Abcdefgh", { requireDigit: false }), []);
  assert.deepEqual(errorsOf("abcdefgh", { requireUpper: false, requireDigit: false }), []);
});

test("symbol rule", () => {
  assert.deepEqual(errorsOf("Abcdefg1"), []);
  assert.deepEqual(errorsOf("Abcdefg1", { requireSymbol: true }), ["no_symbol"]);
  assert.deepEqual(errorsOf("Abcdefg1!", { requireSymbol: true }), []);
  assert.deepEqual(errorsOf("Abcdefg1_", { requireSymbol: true }), []);
  assert.deepEqual(errorsOf("Abcdefg1-", { requireSymbol: true }), []);
  // whitespace is not a symbol
  assert.deepEqual(errorsOf("Abcdefg1 ", { requireSymbol: true }), ["whitespace", "no_symbol"]);
});

test("common passwords are rejected without regard to case", () => {
  const opts = { requireUpper: false, requireDigit: false, minLength: 1 };
  for (const word of ["password", "123456", "qwerty", "letmein", "admin"]) {
    assert.deepEqual(errorsOf(word, opts), ["common"], word);
  }
  assert.deepEqual(errorsOf("PASSWORD", opts), ["common"]);
  assert.deepEqual(errorsOf("LetMeIn", opts), ["common"]);
  assert.deepEqual(errorsOf("password1", opts), []);
});

test("repeat limit boundary", () => {
  assert.deepEqual(errorsOf("Abbbcde1"), []);
  assert.deepEqual(errorsOf("Abbbbcd1"), ["repeated"]);
  assert.deepEqual(errorsOf("Abbcdbb1"), []);
  assert.deepEqual(errorsOf("Abbbcde1", { maxRepeat: 2 }), ["repeated"]);
  assert.deepEqual(errorsOf("Abbcdee1", { maxRepeat: 2 }), []);
  assert.deepEqual(errorsOf("Abbbbcd1", { maxRepeat: 4 }), []);
  assert.deepEqual(errorsOf("Abbbbbc1", { maxRepeat: 4 }), ["repeated"]);
  assert.deepEqual(errorsOf("1111Abcd", { maxRepeat: 3 }), ["repeated"]);
  assert.deepEqual(errorsOf("Abcd1111", { maxRepeat: 3 }), ["repeated"]);
});

test("repeat check is case sensitive", () => {
  assert.deepEqual(errorsOf("AaAaAaA1"), []);
  assert.deepEqual(errorsOf("aaaAbcd1"), []);
  assert.deepEqual(errorsOf("aaaaAbc1"), ["repeated"]);
});

test("username rule", () => {
  assert.deepEqual(errorsOf("Xjohn123", { username: "john" }), ["contains_username"]);
  assert.deepEqual(errorsOf("XJOHN123", { username: "john" }), ["contains_username"]);
  assert.deepEqual(errorsOf("Xjohn123", { username: "JOHN" }), ["contains_username"]);
  assert.deepEqual(errorsOf("Xzed12345", { username: "zed" }), ["contains_username"]);
  assert.deepEqual(errorsOf("Xzed12345", { username: "ze" }), []);
  assert.deepEqual(errorsOf("Xzed12345", { username: "" }), []);
  assert.deepEqual(errorsOf("Xmary123", { username: "john" }), []);
  assert.deepEqual(errorsOf("Xjohn123", { username: 42 }), []);
  assert.deepEqual(errorsOf("Xjohn123", {}), []);
});

test("errors come in a fixed order", () => {
  const all = checkPassword("pass word aaaa", {
    minLength: 20,
    maxLength: 10,
    requireSymbol: true,
    username: "word",
  });
  assert.equal(all.ok, false);
  assert.deepEqual(all.errors, [
    "too_short",
    "too_long",
    "whitespace",
    "no_upper",
    "no_digit",
    "no_symbol",
    "repeated",
    "contains_username",
  ]);
  assert.deepEqual(errorsOf("ADMIN", { minLength: 1, maxRepeat: 0, requireDigit: false }), ["common", "repeated"]);
});

test("options do not change the defaults", () => {
  checkPassword("abc", { minLength: 1, requireUpper: false });
  assert.equal(DEFAULTS.minLength, 8);
  assert.equal(DEFAULTS.requireUpper, true);
  assert.deepEqual(errorsOf("abc"), ["too_short", "no_upper", "no_digit"]);
});
