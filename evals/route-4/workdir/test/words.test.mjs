import { test } from "node:test";
import assert from "node:assert/strict";
import { countWords } from "../src/words.mjs";

test("countWords counts each word", () => {
  assert.equal(countWords("one two three"), 3);
});

test("an empty text has no words", () => {
  assert.equal(countWords(""), 0);
});
