import { test } from "node:test";
import assert from "node:assert/strict";
import { renderProjects } from "../src/render.mjs";
import { createProject } from "../src/store.mjs";

test("the list links each project", () => {
  const html = renderProjects(createProject([], "Spring launch"));
  assert.match(html, /href="\/projects\/1"/);
});
