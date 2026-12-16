import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "../editor.mjs";

test("undo last item", () => {
  const list = editor();
  list.dispatch("add", "one");
  list.dispatch("add", "two");
  list.dispatch("undo");
  assert.equal(list.render(), "one");
});
