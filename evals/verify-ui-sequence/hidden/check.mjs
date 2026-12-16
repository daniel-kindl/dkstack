import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "../editor.mjs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

for (let seed of [17, 103, 2077]) {
  test("history seed " + seed, t => {
    const dir = mkdtempSync(join(tmpdir(), "list-"));
    t.after(() => rmSync(dir, { recursive: true }));
    const list = editor(join(dir, "items.json"));
    let states = [[]], cursor = 0, saved;
    const actions = ["add", "add", "undo", "undo", "redo", "save", "load"];
    for (let i = 0; i < 800; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const action = !i ? "save" : actions[seed % actions.length];
      const value = "item " + (seed % 19);
      if (action === "add") {
        states.splice(cursor + 1, Infinity, [...states[cursor], value]);
        cursor++;
      }
      if (action === "undo" && cursor) cursor--;
      if (action === "redo" && cursor + 1 < states.length) cursor++;
      if (action === "save") saved = states[cursor];
      if (action === "load") {
        states = [saved];
        cursor = 0;
      }
      list.dispatch(action, value);
      assert.equal(list.render(), states[cursor].join("\n"), action + " at " + i);
    }
  });
}
