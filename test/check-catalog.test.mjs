import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { CATALOG, checkCatalog } from "../scripts/check-catalog.mjs";
import { makeTree, removeTree } from "./helpers.mjs";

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

test("the catalog has the 21 skill names", () => {
  assert.equal(CATALOG.length, 21);
  assert.equal(new Set(CATALOG).size, 21);
  assert.ok(CATALOG.includes("dk-factory"));
  assert.ok(CATALOG.includes("dk-design"));
  assert.ok(CATALOG.includes("dk-critique"));
  assert.ok(CATALOG.includes("dk-deliver"));
  assert.ok(CATALOG.includes("dk"));
  assert.ok(CATALOG.includes("dk-init"));
  assert.ok(!CATALOG.includes("dk-setup"));
});

test("the repository has exactly the catalog skills", async () => {
  assert.deepEqual(await checkCatalog(repoRoot), []);
});

test("a tree with exactly the catalog passes", async () => {
  assert.deepEqual(await errorsFor(CATALOG), []);
});

test("a missing skill fails", async () => {
  const errors = await errorsFor(CATALOG.filter((name) => name !== "dk-audit"));
  assert.deepEqual(errors, ["skills/dk-audit: a catalog skill is missing"]);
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
  assert.match(ok.stdout, /21 catalog skill\(s\) present/);

  const root = await makeTree({ "skills/dk/SKILL.md": "x\n" });
  try {
    const bad = spawnSync(process.execPath, [script, root], { encoding: "utf8" });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /skills\/dk-audit: a catalog skill is missing/);
  } finally {
    await removeTree(root);
  }
});
