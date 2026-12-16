import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { sample } from "../sample.mjs";

test("order export", () => {
  assert.equal(sample, readFileSync("test/export.txt", "utf8"));
});
