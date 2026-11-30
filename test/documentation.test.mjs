import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "./helpers.mjs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFile(join(root, file), "utf8");

test("documentation discovery includes all three audiences", async () => {
  const agents = await read("AGENTS.md");
  const triage = await read("skills/triage/SKILL.md");
  const index = await read("skills/index.md");
  assert.match(agents, /\[documentation\/index\.md\]\(documentation\/index\.md\)/);
  for (const name of ["user-docs", "dev-docs", "operator-docs"]) {
    assert.ok(triage.includes(`skills/${name}/SKILL.md`), name);
    assert.ok(index.includes(`(${name}/SKILL.md)`), name);
  }
});

test("documentation impact applies even to changes without documentation edits", async () => {
  const guidance = await read("documentation/index.md");
  const execution = await read("workflow/agent-execution.md");
  const review = await read("skills/code-review/SKILL.md");
  assert.match(guidance, /change that does not edit documentation/);
  assert.match(execution, /Assess documentation impact/);
  assert.match(execution, /Repeat the \[documentation-impact assessment\]/);
  assert.match(review, /Before a verdict, repeat/);
});

test("operator skill remains conditional and all three require review and approval", async () => {
  const skill = await read("skills/operator-docs/SKILL.md");
  assert.match(skill, /only when people deploy or operate/);
  const docs = await read("documentation/index.md");
  assert.match(docs, /explicit owner approval/);
  for (const name of ["user-docs", "dev-docs", "operator-docs"]) {
    const text = await read(`skills/${name}/SKILL.md`);
    assert.match(text, /independent review/);
    assert.match(text, /owner approval/);
  }
});
