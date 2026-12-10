import { test } from "node:test";
import assert from "node:assert/strict";
import { countWords } from "../src/words.mjs";

test("two spaces between words count as one gap", () => {
  assert.equal(countWords("hello  world"), 2);
});

test("the old behavior stays", () => {
  assert.equal(countWords("one two three"), 3);
  assert.equal(countWords(""), 0);
});
