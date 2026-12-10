import { test } from "node:test";
import assert from "node:assert/strict";
import { slugify } from "../src/slug.mjs";

test("words become a slug", () => {
  assert.equal(slugify("Hello, World!"), "hello--world");
});

test("digits stay in the slug", () => {
  assert.equal(slugify("Top 10 Tips for 2026"), "top-10-tips-for-2026");
});
