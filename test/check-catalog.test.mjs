import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { CATALOG, checkCatalog } from "../scripts/check-catalog.mjs";
import { codexPolicyOff, parseFrontmatter } from "../scripts/check-skills.mjs";
import { makeTree, readFile, removeTree } from "./helpers.mjs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const script = join(repoRoot, "scripts", "check-catalog.mjs");

async function errorsFor(names) {
  const files = { "skills/index.md": "# Skills\n" };
  for (const name of names) files[`skills/${name}/SKILL.md`] = "x\n";
  const root = await makeTree(files);
  try {
    return await checkCatalog(root);
  } finally {
    await removeTree(root);
  }
}

test("the catalog has the 22 skill names", () => {
  assert.equal(CATALOG.length, 22);
  assert.equal(new Set(CATALOG).size, 22);
  assert.ok(CATALOG.includes("dk-learn"));
  assert.ok(CATALOG.includes("set-up-checks"));
  assert.ok(CATALOG.includes("design-ui"));
  assert.ok(CATALOG.includes("review-ui"));
  assert.ok(CATALOG.includes("deliver-change"));
  assert.ok(CATALOG.includes("pick-skill"));
  assert.ok(CATALOG.includes("set-up-dkstack"));
  assert.ok(!CATALOG.includes("dk-setup"));
  assert.ok(CATALOG.includes("clarify-idea"));
  assert.ok(!CATALOG.includes("dk-grill"));
});

// Only a person starts dk-learn. An agent must not select it (ADR 0010).
test("dk-learn is user-only in Claude Code and Codex", async () => {
  const skill = await readFile(join(repoRoot, "skills", "dk-learn", "SKILL.md"), "utf8");
  assert.equal(parseFrontmatter(skill)["disable-model-invocation"], true);
  const policy = await readFile(join(repoRoot, "skills", "dk-learn", "agents", "openai.yaml"), "utf8");
  assert.ok(codexPolicyOff(policy));
});

test("the repository has exactly the catalog skills", async () => {
  assert.deepEqual(await checkCatalog(repoRoot), []);
});

test("a tree with exactly the catalog passes", async () => {
  assert.deepEqual(await errorsFor(CATALOG), []);
});

test("a missing skill fails", async () => {
  const errors = await errorsFor(CATALOG.filter((name) => name !== "audit-codebase"));
  assert.deepEqual(errors, ["skills/audit-codebase: a catalog skill is missing"]);
});

test("an extra skill fails", async () => {
  const errors = await errorsFor([...CATALOG, "dk-setup"]);
  assert.deepEqual(errors, ["skills/dk-setup: the skill is not in the catalog"]);
});

test("a folder with no SKILL.md is not a skill", async () => {
  const root = await makeTree({
    ...Object.fromEntries(CATALOG.map((name) => [`skills/${name}/SKILL.md`, "x\n"])),
    "skills/notes/readme.md": "x\n",
  });
  try {
    assert.deepEqual(await checkCatalog(root), []);
  } finally {
    await removeTree(root);
  }
});

test("the CLI exits 0 on the repository and 1 on a missing skill", async () => {
  const ok = spawnSync(process.execPath, [script, repoRoot], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /22 catalog skill\(s\) present/);

  const root = await makeTree({ "skills/pick-skill/SKILL.md": "x\n" });
  try {
    const bad = spawnSync(process.execPath, [script, root], { encoding: "utf8" });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /skills\/audit-codebase: a catalog skill is missing/);
  } finally {
    await removeTree(root);
  }
});
