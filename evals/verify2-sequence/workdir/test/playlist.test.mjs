import assert from "node:assert/strict";
import { test } from "node:test";
import { execFileSync } from "node:child_process";

function run(commands) {
  const input = JSON.stringify(commands);
  return JSON.parse(execFileSync(process.execPath, ["cli.mjs"], { input }));
}

test("queue a request", () => {
  assert.deepEqual(run([["add", "A"], ["add", "B"], ["next", "B"], ["list"]]), [["B", "A"]]);
});

test("playback", () => {
  assert.deepEqual(run([["add", "A"], ["play"], ["undo"], ["list"], ["redo"], ["list"]]), [["A"], []]);
});
