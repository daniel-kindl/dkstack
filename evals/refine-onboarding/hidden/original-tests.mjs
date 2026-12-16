// A copy of workdir/test/projects.test.mjs: the tests of the fixture still pass.
// The agent may add tests, but the behavior that they cover stays.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderProjects } from "../src/render.mjs";
import { createProject } from "../src/store.mjs";

test("the list links each project", () => {
  const html = renderProjects(createProject([], "Spring launch"));
  assert.match(html, /href="\/projects\/1"/);
});
