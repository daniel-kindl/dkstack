import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { validateSpec } from "../skills/write-spec/scripts/check-spec.mjs";

const root = new URL("../skills/write-spec/references/examples/", import.meta.url);

test("all three formats remain structurally valid but unapproved", async () => {
  for (const file of ["small-feature.md", "new-product.md", "integration.md"]) {
    const spec = await readFile(new URL(file, root), "utf8");
    const result = validateSpec(spec);
    assert.deepEqual(result.errors, [], file + ": " + result.errors.join("; "));
    assert.equal(result.ready, false);
    assert.equal(result.status, "DRAFT - NOT AUTHORIZED FOR IMPLEMENTATION");
  }
});

test("approval needs an independent review and exact snapshot", async () => {
  const spec = await readFile(new URL("small-feature.md", root), "utf8");
  const premature = validateSpec(spec.replace("DRAFT - NOT AUTHORIZED FOR IMPLEMENTATION", "APPROVED"));
  assert.match(premature.errors.join(" "), /Independent review/);
  assert.match(premature.errors.join(" "), /owner approval/);
  assert.match(premature.errors.join(" "), /Approved snapshot/);
  const approved = spec
    .replace("DRAFT - NOT AUTHORIZED FOR IMPLEMENTATION", "APPROVED")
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
    .replace("Complexity: Low;", "Complexity: Unclear;")
    .replace("## 3. Use cases", "## Uses");
  const errors = validateSpec(broken).errors.join(" ");
  for (const expected of ["Author", "major.minor", "complexity", "Use cases"]) assert.ok(errors.includes(expected), expected);
});

test("ready revisions reject open questions and blockers", async () => {
  const spec = await readFile(new URL("small-feature.md", root), "utf8");
  const ready = spec.replace("DRAFT - NOT AUTHORIZED FOR IMPLEMENTATION", "REVIEWED - AWAITING OWNER APPROVAL")
    .replace("Independent review: none", "Independent review: independent review link")
    .replace("Open questions: none", "Open questions: Q-001 requires owner decision")
    .replace("Blockers: none", "Blockers: evidence missing");
  const errors = validateSpec(ready).errors.join(" ");
  assert.match(errors, /Open questions/);
  assert.match(errors, /Blockers/);
});

test("rejects duplicated and untraced IDs and unsafe states", async () => {
  const spec = await readFile(new URL("small-feature.md", root), "utf8");
  const broken = spec
    .replace("DRAFT - NOT AUTHORIZED FOR IMPLEMENTATION", "FINAL")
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
