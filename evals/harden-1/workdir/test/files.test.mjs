import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { resolveUpload } from "../src/files.mjs";

const base = join("/srv", "uploads");

test("a plain name stays in the base folder", () => {
  assert.equal(resolveUpload(base, "photo.png"), join(base, "photo.png"));
});

test("a name with a folder is joined", () => {
  assert.equal(resolveUpload(base, "2026/photo.png"), join(base, "2026", "photo.png"));
});

test("percent-encoded characters are decoded", () => {
  assert.equal(resolveUpload(base, "my%20photo.png"), join(base, "my photo.png"));
});
