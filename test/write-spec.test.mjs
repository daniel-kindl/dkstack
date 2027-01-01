import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readFile } from "./helpers.mjs";
import { validateSpec } from "../skills/write-spec/scripts/check-spec.mjs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

const root = new URL("../skills/write-spec/references/examples/", import.meta.url);

test("all three formats remain structurally valid but unapproved", async () => {
  for (const file of ["small-feature.md", "new-product.md", "integration.md"]) {
    const spec = await readFile(new URL(file, root), "utf8");
    const result = validateSpec(spec);
    assert.deepEqual(result.errors, [], file + ": " + result.errors.join("; "));
    assert.equal(result.ready, false);
    assert.equal(result.status, "DRAFT");
  }
});

test("approval needs an independent review and exact snapshot", async () => {
  const spec = await readFile(new URL("small-feature.md", root), "utf8");
  const premature = validateSpec(spec.replace("Status: DRAFT\n", "Status: APPROVED\n"));
  assert.match(premature.errors.join(" "), /Independent review/);
  assert.match(premature.errors.join(" "), /owner approval/);
  assert.match(premature.errors.join(" "), /Approved snapshot/);
  const approved = spec
    .replace("Status: DRAFT\n", "Status: APPROVED\n")
    .replace("Approval reference: none", "Approval reference: owner comment URL at exact snapshot")
    .replace("Independent review: none", "Independent review: separate agent review URL")
    .replace("- Independent review: separate agent review URL", "- Independent review: separate agent review URL\n- Approved snapshot: issue comment URL with full immutable-by-policy version");
  assert.deepEqual(validateSpec(approved).errors, []);
  assert.equal(validateSpec(approved).ready, true);
});

test("missing sections, metadata, versions, and invalid complexity fail", async () => {
  const spec = await readFile(new URL("small-feature.md", root), "utf8");
  const broken = spec
    .replace("- Author: example author\n", "")
    .replace("Specification version: 0.1", "Specification version: v1")
    .replace(/^- Complexity: Low\b/m, "- Complexity: Unclear")
    .replace("## 3. Use cases", "## Uses");
  const errors = validateSpec(broken).errors.join(" ");
  for (const expected of ["Author", "major.minor", "complexity", "Use cases"]) assert.ok(errors.includes(expected), expected);
});

test("ready revisions reject open questions and blockers", async () => {
  const spec = await readFile(new URL("small-feature.md", root), "utf8");
  const ready = spec.replace("Status: DRAFT\n", "Status: REVIEWED - AWAITING OWNER APPROVAL\n")
    .replace("Independent review: none", "Independent review: independent review link")
    .replace("Open questions: none", "Open questions: Q-001 requires owner decision")
    .replace("Blockers: none", "Blockers: evidence missing");
  const errors = validateSpec(ready).errors.join(" ");
  assert.match(errors, /Open questions/);
  assert.match(errors, /Blockers/);
});

test("only a blocked specification has an open question", async () => {
  const spec = await readFile(new URL("small-feature.md", root), "utf8");
  const open = spec.replace("Open questions: none", "Open questions: Q-001 is the limit 50 or 100? Recommended: 50");
  assert.match(validateSpec(open).errors.join(" "), /Open questions/);
  const blocked = validateSpec(open.replace("Status: DRAFT\n", "Status: BLOCKED\n"));
  assert.deepEqual(blocked.errors, []);
  assert.equal(blocked.ready, false);
  assert.match(validateSpec(spec.replace("Status: DRAFT\n", "Status: BLOCKED\n")).errors.join(" "), /BLOCKED needs/);
  const cut = spec.replace("Status: DRAFT\n", "Status: BLOCKED\n").replace(/^(Open questions|Blockers): .*\n/gm, "");
  assert.match(validateSpec(cut).errors.join(" "), /Missing line: Open questions.*Missing line: Blockers/);
});

test("an undecided value outside the question line is an open question", async () => {
  const spec = await readFile(new URL("small-feature.md", root), "utf8");
  for (const words of ["TBD", "to be decided", "to be determined"]) {
    const hidden = spec.replace("existing store.", `existing store. The maximum length is ${words}.`);
    assert.match(validateSpec(hidden).errors.join(" "), /Undecided/, words);
  }
  const product = spec.replace("existing store.", "existing store of the TODO application.");
  assert.deepEqual(validateSpec(product).errors, []);
});

test("rejects duplicated and untraced IDs and unsafe states", async () => {
  const spec = await readFile(new URL("small-feature.md", root), "utf8");
  const broken = spec
    .replace("Status: DRAFT\n", "Status: FINAL\n")
    .replace("R-002:", "R-001:")
    .replace("AC-002:", "AC-001:")
    .replace("Trace: R-001 -> AC-001 -> follow-up work.", "no trace")
    .replace("Out of scope:", "R-999 is mentioned.\nOut of scope:");
  const errors = validateSpec(broken).errors.join(" ");
  for (const expected of ["status", "Duplicate requirement", "Duplicate acceptance", "missing acceptance or trace", "R-999"]) assert.ok(errors.includes(expected), expected);
});

test("the integration scenario covers retry and failure contracts", async () => {
  const text = await readFile(new URL("integration.md", root), "utf8");
  for (const term of ["retry", "duplicate", "invalid payload", "atomic", "timeout"]) {
    assert.ok(text.toLowerCase().includes(term));
  }
});

test("the old long draft status is no longer accepted", async () => {
  const spec = await readFile(new URL("small-feature.md", root), "utf8");
  const old = validateSpec(spec.replace("Status: DRAFT\n", "Status: DRAFT - NOT AUTHORIZED FOR IMPLEMENTATION\n"));
  assert.match(old.errors.join(" "), /Unknown or unsafe status/);
});

// #417 and L1 on #418: the script runs through a symlinked skill folder,
// also when Node keeps the symlink path of the main module.
for (const flags of [[], ["--preserve-symlinks-main"]]) {
  test(`check-spec runs when its skill folder is a symlink ${flags.join(" ")}`.trim(), (t) => {
    const dir = mkdtempSync(join(tmpdir(), "write-spec-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const link = join(dir, "write-spec");
    symlinkSync(join(repoRoot, "skills", "write-spec"), link, "junction");
    const r = spawnSync(process.execPath, [...flags, join(link, "scripts", "check-spec.mjs")], { encoding: "utf8" });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /Usage:/);
  });
}
