import assert from "node:assert/strict";
import { test } from "node:test";

import { label } from "../label.mjs";

test("heading", () => {
  assert.equal(label(" Team "), "Folder: Team");
  assert.equal(label("A+B"), "Folder: A+B");
});
