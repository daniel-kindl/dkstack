// The checks cases of evals/: the workdir as given fails, the reference passes,
// and each decoy fails. The cases run at the same time, each in its own child
// processes, and this file runs apart from the unit tests of eval-experiment.mjs.

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { removeTree, readFile } from "./helpers.mjs";
import { gradeChecks, parseArm, prepareArm } from "../scripts/eval-experiment.mjs";

const repo = fileURLToPath(new URL("..", import.meta.url));

// Copy a reference or a decoy over a work folder. Its answer.json is the answer,
// and its transcript.txt is the transcript of the run, not files. Its apply.sh, if
// any, then runs in the work folder, for example to commit. Return the transcript.
async function applyResult(from, work) {
  const { cp } = await import("node:fs/promises");
  await cp(from, work, { recursive: true, filter: (src) => !/(answer\.json|apply\.sh|transcript\.txt)$/.test(src) });
  const script = join(from, "apply.sh");
  if (existsSync(script)) {
    const r = spawnSync("bash", [script], { cwd: work, encoding: "utf8" });
    assert.equal(r.status, 0, `${script} failed: ${r.stderr}`);
  }
  const transcript = join(from, "transcript.txt");
  return existsSync(transcript) ? readFile(transcript, "utf8") : "";
}

const { listCases, loadCase } = await import("../scripts/eval.mjs");
const checksCases = [];
for (const id of await listCases(repo)) {
  const tc = await loadCase(repo, id);
  if (tc.grade.type === "checks") checksCases.push(tc);
}

// These decoys hang until the check timeout. A timeout counts as a failure, so
// a short timeout keeps their meaning and costs 10 seconds, not 60. Each other
// grading keeps the default timeout, so a slow check never looks like a failure.
const HANGING_DECOYS = new Set(["cache-race/decoys/b-service-bypass", "cache-race/decoys/c-ttl"]);
const HANG_TIMEOUT_MS = 10_000;

const concurrency = { concurrency: availableParallelism() };

describe("the checks cases", concurrency, () => {
  describe("each case of the checks type is valid: the workdir fails and the reference passes", concurrency, () => {
    for (const tc of checksCases) {
      test(tc.id, { timeout: 600_000 }, async () => {
        const id = tc.id;
        const reference = join(repo, "evals", id, "reference");
        assert.ok(existsSync(reference), `${id} needs a reference folder`);
        const answerFile = join(reference, "answer.json");
        const answer = existsSync(answerFile) ? `\`\`\`json\n${await readFile(answerFile, "utf8")}\n\`\`\`` : "";
        const before = await prepareArm(repo, tc, parseArm("none"));
        const given = await gradeChecks(repo, tc, before, tc.grade.answer ? "```json\n{}\n```" : "");
        assert.notEqual(given.status, "pass", `${id}: the workdir as given must not pass`);
        await removeTree(before);
        const after = await prepareArm(repo, tc, parseArm("none"));
        const transcript = await applyResult(reference, after);
        const fixed = await gradeChecks(repo, tc, after, answer, { transcript });
        assert.equal(fixed.status, "pass", `${id}: the reference must pass: ${JSON.stringify(fixed.parts)}`);
        await removeTree(after);
      });
    }
  });

  describe("each decoy of a checks case fails a primary check, and a code decoy passes the visible suite", concurrency, () => {
    for (const tc of checksCases) {
      const dir = join(repo, "evals", tc.id, "decoys");
      if (!existsSync(dir)) continue;
      for (const name of readdirSync(dir).sort()) {
        test(`${tc.id}/decoys/${name}`, { timeout: 600_000 }, async () => {
          const decoy = join(dir, name);
          const answerFile = join(decoy, "answer.json");
          const answer = existsSync(answerFile) ? `\`\`\`json\n${await readFile(answerFile, "utf8")}\n\`\`\`` : "";
          const work = await prepareArm(repo, tc, parseArm("none"));
          const transcript = await applyResult(decoy, work);
          const g = await gradeChecks(repo, tc, work, answer || (tc.grade.answer ? "```json\n{}\n```" : ""), { transcript, ...(HANGING_DECOYS.has(`${tc.id}/decoys/${name}`) && { timeoutMs: HANG_TIMEOUT_MS }) });
          await removeTree(work);
          assert.notEqual(g.status, "pass", `${tc.id}/decoys/${name} must not pass: ${JSON.stringify(g.parts)}`);
          if ("suite" in g.parts) assert.equal(g.parts.suite, true, `${tc.id}/decoys/${name} must pass the visible suite`);
        });
      }
    }
  });

  test("each hanging decoy exists", () => {
    for (const path of HANGING_DECOYS) assert.ok(existsSync(join(repo, "evals", path)), path);
  });
});
