#!/usr/bin/env node
// Check that skills/ has exactly the skills of the dkstack catalog.
// A skill is a folder in skills/ with a SKILL.md file. The check fails for a
// catalog skill that is missing and for a skill that is not in the catalog.
// ADR 0003 records the catalog, and ADR 0005 adds deliver-change as dk-deliver, and ADR 0008 adds set-up-checks as dk-factory, and ADR 0010 adds teach-me as dk-learn.
// ADR 0012 drops the dk- prefix, one group of skills at a time.

import { readdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const CATALOG = [
  "audit-codebase",
  "build-change",
  "choose-architecture",
  "clarify-idea",
  "debug-failure",
  "delegate-work",
  "deliver-change",
  "design-ui",
  "fix-risks",
  "optimize-performance",
  "pick-skill",
  "plan-slices",
  "review-change",
  "review-ui",
  "set-up-checks",
  "set-up-dkstack",
  "simplify-code",
  "teach-me",
  "update-docs",
  "write-clearly",
  "write-pr",
  "write-spec",
];

async function hasSkillFile(dir) {
  try {
    return (await stat(join(dir, "SKILL.md"))).isFile();
  } catch {
    return false;
  }
}

export async function checkCatalog(root) {
  const skillsDir = join(root, "skills");
  const found = [];
  for (const entry of await readdir(skillsDir, { withFileTypes: true })) {
    if (entry.isDirectory() && (await hasSkillFile(join(skillsDir, entry.name)))) found.push(entry.name);
  }
  const errors = [];
  for (const name of CATALOG) {
    if (!found.includes(name)) errors.push(`skills/${name}: a catalog skill is missing`);
  }
  for (const name of found.sort()) {
    if (!CATALOG.includes(name)) errors.push(`skills/${name}: the skill is not in the catalog`);
  }
  return errors;
}

async function main() {
  const root = resolve(process.argv[2] ?? ".");
  const errors = await checkCatalog(root);
  if (errors.length > 0) {
    for (const message of errors) console.error(message);
    process.exitCode = 1;
    return;
  }
  console.log(`${CATALOG.length} catalog skill(s) present.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
