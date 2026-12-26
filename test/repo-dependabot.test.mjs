import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "./helpers.mjs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

// This test covers dkstack's github-actions, pip and npm configuration.
// The bootstrap skill has separate tests (issue #36).
test("the repository Dependabot file updates the pinned actions, Python and website packages weekly", async () => {
  const file = await readFile(join(repoRoot, ".github", "dependabot.yml"), "utf8");
  assert.match(file, /^version: 2$/m);
  const ecosystems = [...file.matchAll(/^\s*- package-ecosystem:\s*"([^"]+)"/gm)].map((m) => m[1]);
  assert.deepEqual(ecosystems, ["github-actions", "pip", "npm"]);
  assert.match(file, /^ {4}directory: "\/"$/m);
  assert.match(file, /^ {4}schedule:\n {6}interval: "weekly"$/m);
  const pip = file.split(/\n(?=  - package-ecosystem: )/).slice(1).find((e) => e.includes('package-ecosystem: "pip"'));
  assert.match(pip, /directory: "\/\.github"/);
  assert.match(pip, /interval: "weekly"/);
  const npm = file.split(/\n(?=  - package-ecosystem: )/).slice(1).find((e) => e.includes('package-ecosystem: "npm"'));
  assert.match(npm, /directory: "\/website"/);
  assert.match(npm, /interval: "weekly"/);
  assert.match(npm, /^ {4}commit-message:\n {6}prefix: "build"$/m);
});

// Dependabot titles must pass the title check. Without a prefix, the title starts with "Bump".
// check-title.test.mjs tests the title rules, such as the 80-character limit.
test("the repository Dependabot file sets the ci prefix for commit titles", async () => {
  const file = await readFile(join(repoRoot, ".github", "dependabot.yml"), "utf8");
  assert.match(file, /^ {4}commit-message:\n {6}prefix: "ci"$/m);
});
