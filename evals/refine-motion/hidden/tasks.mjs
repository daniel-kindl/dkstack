// The motion change keeps the task logic and the markup: addTask, toggleTask
// and renderTask with one task give the same result as before. A new optional
// argument of renderTask, for example a class for the task that just changed,
// is allowed.
import { fail } from "./lib.mjs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const before = await import(pathToFileURL(resolve("hidden-grade/tasks.before.mjs")).href);
const after = await import(pathToFileURL(resolve("src/tasks.mjs")).href);
const run = (m) => {
  let tasks = m.addTask([], "  ");
  for (const title of ["Buy bread", " Call Sam ", "Water the plants"]) tasks = m.addTask(tasks, title);
  tasks = m.toggleTask(tasks, 2);
  tasks = m.toggleTask(m.toggleTask(tasks, 3), 3);
  return JSON.stringify({ tasks, html: tasks.map((t) => m.renderTask(t)) });
};
if (run(after) !== run(before)) fail("the task logic or the task markup changed");
