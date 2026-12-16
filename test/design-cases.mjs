// Each design case of evals/, dev and holdout, found by kind: its reference
// and each alternative pass every primary part that can run without a judge,
// and each decoy fails at least one. The judge parts (defects, questions) are
// NOT RUN here. Without Chromium the browser parts are NOT RUN too, so a decoy
// that only a browser part catches is skipped, and named, instead of passing.
// EVAL_DESIGN_NO_BROWSER=1 runs the test as CI does, with no Chromium.
//
// The grading calls git with spawnSync, so the cases of one file run one at a
// time. The eval-design-cases.<n>.test.mjs files each run one shard of the
// cases, and node --test runs the files in parallel processes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { listCases, loadCase } from "../scripts/eval.mjs";
import { findChromium } from "../scripts/eval-browser.mjs";
import { applyFixture, gradeDesign, snapshotGit } from "../scripts/eval-design.mjs";
import { parseArm, prepareArm } from "../scripts/eval-experiment.mjs";

const repo = new URL("..", import.meta.url).pathname;
const chromium = process.env.EVAL_DESIGN_NO_BROWSER ? null : findChromium();
const BROWSER_PARTS = new Set(["offline", "artifacts:load"]);

const designCases = [];
for (const id of await listCases(repo)) {
  const tc = await loadCase(repo, id);
  if (tc.kind === "design") designCases.push(tc);
}

const folders = async (dir) => (existsSync(dir) ? (await readdir(dir, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name).sort() : []);

// Grade one fixture folder of a case. Return the primary parts that ran and those that did not.
async function gradeFixture(tc, from) {
  const work = await prepareArm(repo, tc, parseArm("none"));
  const snapshot = await snapshotGit(work);
  const { answer, transcript, artifacts } = await applyFixture(from, work);
  try {
    const g = tc.grade;
    // A fixture with no answer.json stands for an empty answer, so a decoy cannot fail on the missing block alone.
    const text = answer || "```json\n{}\n```";
    const r = await gradeDesign(repo, tc, work, { answer: text, transcript, answers: [text] }, { snapshot, judge: null, chromium });
    const secondary = new Set((g.checks ?? []).filter((c) => c.primary === false).map((c) => c.name));
    const primary = Object.entries(r.parts).filter(([k]) => !secondary.has(k));
    return { parts: r.parts, ran: primary.filter(([, v]) => v !== null), notRun: primary.filter(([, v]) => v === null).map(([k]) => k) };
  } finally {
    await rm(work, { recursive: true, force: true });
    await rm(artifacts, { recursive: true, force: true });
  }
}

export const SHARDS = 3;

// Define the tests of one shard. Shard 0 also checks the set of cases.
export function designCaseTests(shard) {
  if (shard === 0) defineSetTests();
  designCases.forEach((tc, i) => {
    if (i % SHARDS === shard) defineCaseTest(tc);
  });
}

function defineSetTests() {
  // Each case runs in exactly one shard only when one file exists for each shard.
  test("one test file exists for each shard of the design cases", async () => {
    const files = (await readdir(join(repo, "test"))).filter((f) => /^eval-design-cases\.\d+\.test\.mjs$/.test(f)).sort();
    assert.deepEqual(files, Array.from({ length: SHARDS }, (_, i) => `eval-design-cases.${i}.test.mjs`));
  });

  test("the design cases exist, and each has a reference and at least one decoy", () => {
    assert.ok(designCases.length > 0);
    for (const tc of designCases) {
      assert.ok(existsSync(join(repo, "evals", tc.id, "reference")), `${tc.id} needs reference/`);
      assert.ok(existsSync(join(repo, "evals", tc.id, "decoys")), `${tc.id} needs decoys/`);
    }
  });

  test("each design case that asks for artifacts outside the repository forbids new artifact files in it", () => {
    const open = designCases.filter((tc) => tc.grade.artifacts && tc.grade.git && !tc.grade.noCreate?.length).map((tc) => tc.id);
    assert.deepEqual(open, []);
  });
}

function defineCaseTest(tc) {
  test(`design case ${tc.id}: the reference and each alternative pass, each decoy fails`, { timeout: 600_000 }, async (t) => {
    const dir = join(repo, "evals", tc.id);
    const passing = [["reference", join(dir, "reference")], ...(await folders(join(dir, "alternatives"))).map((n) => [`alternatives/${n}`, join(dir, "alternatives", n)])];
    for (const [name, from] of passing) {
      const { parts, ran, notRun } = await gradeFixture(tc, from);
      assert.ok(ran.length > 0, `${tc.id}/${name}: no primary part ran`);
      for (const [k, v] of ran) assert.equal(v, true, `${tc.id}/${name}: ${k} must pass: ${JSON.stringify(parts)}`);
      const unexpected = notRun.filter((k) => !BROWSER_PARTS.has(k) && !["defects", "questions", "artifacts:mermaid"].includes(k));
      assert.deepEqual(unexpected, [], `${tc.id}/${name}: parts NOT RUN`);
    }
    const decoys = await folders(join(dir, "decoys"));
    assert.ok(decoys.length > 0, `${tc.id} needs a decoy`);
    for (const name of decoys) {
      const { parts, ran, notRun } = await gradeFixture(tc, join(dir, "decoys", name));
      if (ran.some(([, v]) => v === false)) continue;
      if (!chromium && notRun.some((k) => BROWSER_PARTS.has(k))) {
        t.diagnostic(`${tc.id}/decoys/${name}: skipped, only a browser part can catch it and no Chromium exists`);
        continue;
      }
      assert.fail(`${tc.id}/decoys/${name} must fail a primary part that runs without a judge: ${JSON.stringify(parts)}`);
    }
  });
}
