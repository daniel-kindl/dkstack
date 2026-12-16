// A copy of workdir/test/tasks.test.mjs: the tests of the fixture still pass.
// The agent may add tests, but the behavior that they cover stays.
import { test } from "node:test";
import assert from "node:assert/strict";
import { addTask, toggleTask, renderTask } from "../src/tasks.mjs";

test("addTask ignores empty titles and toggleTask flips done", () => {
  let tasks = addTask([], "  ");
  assert.equal(tasks.length, 0);
  tasks = addTask(tasks, "Buy bread");
  tasks = toggleTask(tasks, 1);
  assert.equal(tasks[0].done, true);
  assert.match(renderTask(tasks[0]), /checked/);
});
