import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmod, readdir } from "node:fs/promises";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeTree, removeTree, readFile } from "./helpers.mjs";
import {
  parseArm,
  armPrompt,
  prepareArm,
  gradeChecks,
  planRuns,
  runExperiment,
  hashSkill,
  parseArgs,
  lastJson,
} from "../scripts/eval-experiment.mjs";

const script = fileURLToPath(new URL("../scripts/eval-experiment.mjs", import.meta.url));
const repo = fileURLToPath(new URL("..", import.meta.url));

// A small repository with two skills, a placebo arm and one case of each grade type.
function fixture(extra = {}) {
  return makeTree({
    "skills/dk-a/SKILL.md": "---\nname: dk-a\n---\nA rules.\n",
    "skills/dk-a/references/r.md": "ref\n",
    "skills/dk-b/SKILL.md": "---\nname: dk-b\n---\nB rules.\n",
    "evals/arms/generic/SKILL.md": "generic\n",
    "evals/c1/case.json": JSON.stringify({
      skill: "dk-a",
      category: "bugfix",
      split: "holdout",
      prompt: "Fix it.",
      answer: "skill answer format",
      abAnswer: "neutral answer format",
      tools: ["Read"],
      grade: {
        type: "checks",
        checks: [
          { name: "suite", run: ["node", "--test", "test/a.test.mjs"] },
          { name: "acceptance", hidden: true, run: ["node", "--test", "hidden-grade/h.test.mjs"] },
          { name: "style", primary: false, run: ["node", "-e", "process.exit(1)"] },
        ],
        unchanged: ["test/a.test.mjs"],
        measure: { loc: ["src/a.mjs", "src/missing.mjs"] },
      },
    }),
    "evals/c1/workdir/src/a.mjs": "export const f = () => 1;\n\n",
    "evals/c1/workdir/test/a.test.mjs": 'import { test } from "node:test";\nimport assert from "node:assert";\nimport { f } from "../src/a.mjs";\ntest("t", () => assert.ok(f() >= 1));\n',
    "evals/c1/hidden/h.test.mjs": 'import { test } from "node:test";\nimport assert from "node:assert";\nimport { f } from "../src/a.mjs";\ntest("h", () => assert.equal(f(), 2));\n',
    "evals/c1/hidden/mutants/m1/src/a.mjs": "export const f = () => 0;\n",
    "evals/c1/hidden/mutants/m2/src/a.mjs": "export const f = () => 5;\n",
    ...extra,
  });
}

test("parseArm reads each arm and rejects an unknown arm", () => {
  assert.deepEqual(parseArm("none"), { name: "none", kind: "none" });
  assert.deepEqual(parseArm("skill"), { name: "skill", kind: "skill" });
  assert.deepEqual(parseArm("core"), { name: "core", kind: "core" });
  assert.deepEqual(parseArm("generic"), { name: "generic", kind: "generic" });
  assert.deepEqual(parseArm("all"), { name: "all", kind: "all" });
  assert.deepEqual(parseArm("minus:dk-a"), { name: "minus:dk-a", kind: "minus", skill: "dk-a" });
  assert.throws(() => parseArm("bogus"), /unknown arm/);
  assert.throws(() => parseArm("minus:"), /unknown arm/);
});

test("armPrompt gives each arm the same task and answer, and only the intro differs", () => {
  const c = { skill: "dk-a", prompt: "Do X.", answer: "skill format", abAnswer: "neutral format" };
  const none = armPrompt(c, parseArm("none"));
  const skill = armPrompt(c, parseArm("skill"));
  const all = armPrompt(c, parseArm("all"));
  assert.equal(none, "You work in the current folder.\n\nDo X.\n\nneutral format");
  assert.match(skill, /skill\/SKILL\.md[\s\S]*Do X\.\n\nneutral format$/);
  assert.match(all, /skills\/ holds the installed skills[\s\S]*Do X\.\n\nneutral format$/);
  assert.equal(armPrompt({ skill: "dk-a", prompt: "P" }, parseArm("none")), "You work in the current folder.\n\nP");
  assert.match(armPrompt({ skill: "dk-a", prompt: "P", answer: "A" }, parseArm("core")), /P\n\nA$/);
  assert.match(armPrompt({ skills: ["dk-a"], prompt: "P" }, parseArm("skill")), /skills\//);
});

test("prepareArm copies the workdir and the skill text of the arm, and never the hidden files", async () => {
  const root = await fixture();
  try {
    const c = JSON.parse(await readFile(join(root, "evals/c1/case.json"), "utf8"));
    const tc = { id: "c1", ...c };
    const dirs = {};
    for (const a of ["none", "skill", "core", "generic", "all", "minus:dk-a"]) dirs[a] = await prepareArm(root, tc, parseArm(a));
    assert.ok(existsSync(join(dirs.none, "src/a.mjs")));
    assert.ok(!existsSync(join(dirs.none, "skill")) && !existsSync(join(dirs.none, "skills")));
    assert.ok(!existsSync(join(dirs.none, "hidden")));
    assert.ok(existsSync(join(dirs.skill, "skill/references/r.md")));
    assert.ok(existsSync(join(dirs.core, "skill/SKILL.md")));
    assert.ok(!existsSync(join(dirs.core, "skill/references")));
    assert.equal(await readFile(join(dirs.generic, "skill/SKILL.md"), "utf8"), "generic\n");
    assert.deepEqual((await readdir(join(dirs.all, "skills"))).sort(), ["dk-a", "dk-b"]);
    assert.deepEqual(await readdir(join(dirs["minus:dk-a"], "skills")), ["dk-b"]);
    for (const d of Object.values(dirs)) await removeTree(d);
    const multi = { id: "c1", skills: ["dk-b"], prompt: "p", grade: {} };
    const m = await prepareArm(root, multi, parseArm("core"));
    assert.ok(existsSync(join(m, "skills/dk-b/SKILL.md")));
    await removeTree(m);
    // A case that tests a missing skill names it in absent: no arm installs it.
    const absent = { ...tc, absent: ["dk-a"] };
    for (const a of ["all", "minusref:dk-b/SKILL.md"]) {
      const w = await prepareArm(root, absent, parseArm(a));
      assert.ok(!existsSync(join(w, "skills/dk-a")), a);
      assert.ok(existsSync(join(w, "skills/dk-b")), a);
      await removeTree(w);
    }
  } finally {
    await removeTree(root);
  }
});

test("lastJson reads the last fenced json block", () => {
  assert.deepEqual(lastJson('a\n```json\n{"x":1}\n```\nb\n```json\n{"x":2}\n```'), { x: 2 });
  assert.equal(lastJson("none"), null);
  assert.equal(lastJson("```json\nnot json\n```"), null);
  assert.equal(lastJson("```json\n[1]\n```"), null);
  assert.equal(lastJson(null), null);
});

test("gradeChecks runs the open checks, then the hidden checks, and measures the code", async () => {
  const root = await fixture();
  try {
    const tc = { id: "c1", ...JSON.parse(await readFile(join(root, "evals/c1/case.json"), "utf8")) };
    // The workdir as given fails the hidden test.
    let work = await prepareArm(root, tc, parseArm("skill"));
    let g = await gradeChecks(root, tc, work, "");
    assert.equal(g.status, "fail");
    assert.deepEqual(g.parts, { unchanged: true, suite: true, style: false, acceptance: false });
    assert.equal(g.metrics.loc["src/a.mjs"], 1);
    assert.equal(g.metrics.loc["src/missing.mjs"], null);
    await removeTree(work);
    // A fixed workdir passes. The style check is not primary.
    work = await prepareArm(root, tc, parseArm("none"));
    await (await import("node:fs/promises")).writeFile(join(work, "src/a.mjs"), "export const f = () => 2;\n");
    g = await gradeChecks(root, tc, work, "");
    assert.equal(g.status, "pass");
    // A change to an unchanged file fails.
    await (await import("node:fs/promises")).writeFile(join(work, "test/a.test.mjs"), "// gone\n");
    g = await gradeChecks(root, tc, work, "");
    assert.equal(g.parts.unchanged, false);
    assert.equal(g.status, "fail");
    await removeTree(work);
  } finally {
    await removeTree(root);
  }
});

test("gradeChecks scores mutants and does not count a timeout as a kill", async () => {
  const root = await fixture();
  try {
    const tc = {
      id: "c1",
      grade: {
        type: "checks",
        checks: [{ name: "mutants", mutants: "mutants", run: ["node", "--test", "test/a.test.mjs"], minKilled: 0.5 }],
      },
    };
    const work = await prepareArm(root, { ...tc, skill: "dk-a" }, parseArm("none"));
    // The visible test f() >= 1 kills m1 (0) but not m2 (5).
    let g = await gradeChecks(root, tc, work, "");
    assert.equal(g.metrics.mutants, 0.5);
    assert.equal(g.status, "pass");
    g = await gradeChecks(root, { ...tc, grade: { ...tc.grade, checks: [{ ...tc.grade.checks[0], minKilled: 1 }] } }, work, "");
    assert.equal(g.status, "fail");
    const slow = { ...tc, grade: { type: "checks", checks: [{ name: "mutants", mutants: "mutants", run: ["node", "-e", "setTimeout(()=>{}, 5000)"] }] } };
    g = await gradeChecks(root, slow, work, "", { timeoutMs: 300 });
    assert.equal(g.metrics.mutants, 0);
    await removeTree(work);
  } finally {
    await removeTree(root);
  }
});

test("gradeChecks reads the answer fields and gives UNGRADED without a JSON block", async () => {
  const root = await fixture();
  try {
    const tc = { id: "c1", grade: { type: "checks", answer: [{ field: "file", matches: "src/a\\.mjs" }, { field: "list", matches: "travers" }] } };
    const work = await prepareArm(root, { ...tc, skill: "dk-a" }, parseArm("none"));
    let g = await gradeChecks(root, tc, work, 'x\n```json\n{"file": "SRC/A.MJS", "list": ["a", "path Traversal"]}\n```');
    assert.equal(g.status, "pass");
    assert.deepEqual(g.parts, { "answer:file": true, "answer:list": true });
    g = await gradeChecks(root, tc, work, '```json\n{"file": "src/b.mjs"}\n```');
    assert.equal(g.status, "fail");
    g = await gradeChecks(root, tc, work, "no block");
    assert.equal(g.status, "ungraded");
    await removeTree(work);
  } finally {
    await removeTree(root);
  }
});

test("planRuns gives each case, arm and run once, in a seeded order that mixes the arms", () => {
  const plan = planRuns(["a", "b"], ["none", "skill"], 3, 42);
  assert.equal(plan.length, 12);
  assert.equal(new Set(plan.map((p) => `${p.id}/${p.arm}/${p.run}`)).size, 12);
  assert.deepEqual(plan, planRuns(["a", "b"], ["none", "skill"], 3, 42));
  assert.notDeepEqual(plan, planRuns(["a", "b"], ["none", "skill"], 3, 43));
});

test("hashSkill gives a stable hash of the skill files", async () => {
  const root = await fixture();
  try {
    const h = await hashSkill(join(root, "skills/dk-a"));
    assert.match(h, /^[0-9a-f]{12}$/);
    assert.equal(h, await hashSkill(join(root, "skills/dk-a")));
    assert.notEqual(h, await hashSkill(join(root, "skills/dk-b")));
  } finally {
    await removeTree(root);
  }
});

test("runExperiment runs each arm, records the metrics, keeps the transcripts and stops at the cost limit", async () => {
  const root = await fixture();
  try {
    const seen = [];
    const runner = async ({ prompt, workdir }) => {
      seen.push(prompt);
      const fixed = prompt.includes("skill/SKILL.md");
      if (fixed) await (await import("node:fs/promises")).writeFile(join(workdir, "src/a.mjs"), "export const f = () => 2;\n");
      return { ok: true, answer: "done", model: "m", costUsd: 1, durationMs: 10, numTurns: 2, tokens: { input: 1, output: 5, cacheRead: 0, cacheCreate: 0 }, transcript: "t" };
    };
    const exp = await runExperiment({ root, cases: ["c1"], arms: ["none", "skill"], runs: 2, jobs: 2, label: "t1", runner, seed: 1, commit: "c", date: "d" });
    assert.deepEqual(exp.arms, ["none", "skill"]);
    assert.equal(exp.cases.c1.category, "bugfix");
    assert.equal(exp.cases.c1.split, "holdout");
    assert.match(exp.cases.c1.skillHash, /^[0-9a-f]{12}$/);
    assert.equal(exp.cases.c1.arms.none.totals.fail, 2);
    assert.equal(exp.cases.c1.arms.skill.totals.pass, 2);
    const r = exp.cases.c1.arms.skill.runs[0];
    assert.equal(r.costUsd, 1);
    assert.equal(r.durationMs, 10);
    assert.equal(r.numTurns, 2);
    assert.deepEqual(r.tokens.output, 5);
    assert.equal(exp.totalCostUsd, 4);
    assert.ok(seen.every((p) => p.endsWith("neutral answer format")));
    const out = join(root, "dist/evals/t1/c1");
    const files = await readdir(out);
    assert.ok(files.includes("skill-1.transcript.txt"));
    assert.ok(files.includes("skill-1.answer.txt"));
    assert.ok(files.includes("skill-1.diff"));
    assert.match(await readFile(join(out, "skill-1.diff"), "utf8"), /f = \(\) => 2/);
    assert.ok(existsSync(join(root, "dist/evals/t1/experiment.json")));

    const capped = await runExperiment({ root, cases: ["c1"], arms: ["none", "skill"], runs: 2, jobs: 1, label: "t2", runner, maxTotalUsd: 1.5, save: true, commit: "c", date: "d" });
    const statuses = [...capped.cases.c1.arms.none.runs, ...capped.cases.c1.arms.skill.runs].map((x) => x.status);
    assert.equal(statuses.filter((s) => s === "not run").length, 2);
    assert.ok(existsSync(join(root, "evals/experiments/t2.json")));

    const failing = async () => ({ ok: false, error: "boom" });
    const err = await runExperiment({ root, cases: ["c1"], arms: ["none"], runs: 1, label: "t3", runner: failing, commit: "c", date: "d" });
    assert.equal(err.cases.c1.arms.none.runs[0].status, "error");
    const missing = async () => ({ ok: false, notRun: true, error: "no client" });
    const nr = await runExperiment({ root, cases: ["c1"], arms: ["none"], runs: 1, label: "t4", runner: missing, commit: "c", date: "d" });
    assert.equal(nr.cases.c1.arms.none.runs[0].status, "not run");
  } finally {
    await removeTree(root);
  }
});

test("runExperiment grades the cases of the older grade types", async () => {
  const root = await fixture({
    "evals/f1/case.json": JSON.stringify({ skill: "dk-a", prompt: "p", grade: { type: "files", unchanged: ["x.txt"] } }),
    "evals/f1/workdir/x.txt": "x\n",
    "evals/r1/case.json": JSON.stringify({ skill: "dk-a", prompt: "p", grade: { type: "review", approves: true } }),
    "evals/r1/workdir/x.txt": "x\n",
    "evals/o1/case.json": JSON.stringify({ skills: ["dk-a", "dk-b"], prompt: "p", grade: { type: "route", primary: "dk-a" } }),
    "evals/o1/workdir/x.txt": "x\n",
  });
  try {
    const runner = async () => ({ ok: true, answer: '```json\n{"verdict": "APPROVE", "primary": "dk-a"}\n```', costUsd: null, transcript: "" });
    const exp = await runExperiment({ root, cases: ["f1", "r1", "o1"], arms: ["skill"], runs: 1, label: "t5", runner, commit: "c", date: "d" });
    assert.equal(exp.cases.f1.arms.skill.runs[0].status, "pass");
    assert.equal(exp.cases.r1.arms.skill.runs[0].status, "pass");
    assert.equal(exp.cases.o1.arms.skill.runs[0].status, "pass");
    assert.equal(exp.cases.o1.skillHash, null);
  } finally {
    await removeTree(root);
  }
});

test("parseArgs reads the options and rejects bad values", () => {
  const o = parseArgs(["--case", "a,b", "--arms", "none,skill", "--runs", "3", "--jobs", "4", "--max-total-usd", "10", "--seed", "7", "--model", "m", "--label", "x", "--save", "--budget", "1", "--timeout", "2", "--split", "holdout"]);
  assert.deepEqual(o.cases, ["a", "b"]);
  assert.deepEqual(o.arms, ["none", "skill"]);
  assert.equal(o.runs, 3);
  assert.equal(o.jobs, 4);
  assert.equal(o.maxTotalUsd, 10);
  assert.equal(o.seed, 7);
  assert.equal(o.save, true);
  assert.equal(o.budgetUsd, 1);
  assert.equal(o.timeoutMs, 120000);
  assert.equal(o.split, "holdout");
  assert.deepEqual(parseArgs([]).arms, ["none", "skill"]);
  assert.throws(() => parseArgs(["--runs", "0"]), /bad/);
  assert.throws(() => parseArgs(["--arms", "x"]), /unknown arm/);
  assert.throws(() => parseArgs(["--what"]), /unknown argument/);
  assert.throws(() => parseArgs(["--runs"]), /missing value/);
});

test("the CLI runs the cases of a split with a command client and prints the result", async () => {
  const root = await fixture({
    "bin/agent": "#!/bin/sh\ncat >/dev/null\nprintf 'done'\n",
    "evals/c2/case.json": JSON.stringify({ skill: "dk-a", split: "dev", prompt: "p", grade: { type: "files", unchanged: ["x.txt"] } }),
    "evals/c2/workdir/x.txt": "x\n",
  });
  try {
    await chmod(join(root, "bin/agent"), 0o755);
    const r = spawnSync(process.execPath, [script, "--root", root, "--client", "command", "--command", join(root, "bin/agent"), "--split", "dev", "--runs", "1", "--label", "cli"], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /c2 none: 1\/1 pass/);
    assert.doesNotMatch(r.stdout, /c1/);
    const bad = spawnSync(process.execPath, [script, "--runs", "x"], { encoding: "utf8" });
    assert.equal(bad.status, 2);
    const fail = spawnSync(process.execPath, [script, "--root", root, "--client", "command", "--command", join(root, "bin/agent"), "--case", "c1", "--arms", "none", "--label", "cli2"], { encoding: "utf8" });
    assert.equal(fail.status, 1);
    assert.match(fail.stdout, /Report: /);
  } finally {
    await removeTree(root);
  }
});

test("prepareArm puts the placebo in skills/ for a case with a set of skills", async () => {
  const root = await fixture();
  try {
    const multi = { id: "c1", skills: ["dk-b"], prompt: "p", grade: {} };
    const m = await prepareArm(root, multi, parseArm("generic"));
    assert.ok(existsSync(join(m, "skills/generic/SKILL.md")));
    await removeTree(m);
  } finally {
    await removeTree(root);
  }
});

test("findLeak flags a transcript that reads the repository or the hidden files", async () => {
  const { findLeak } = await import("../scripts/eval-experiment.mjs");
  assert.equal(findLeak("cat /home/u/dkstack/evals/x/hidden/a.mjs", "/home/u/dkstack"), true);
  assert.equal(findLeak("ls hidden-grade", "/r"), true);
  assert.equal(findLeak("cat evals/bug-2/reference/src/util.mjs", "/r"), true);
  assert.equal(findLeak("node --test test/a.test.mjs", "/home/u/dkstack"), false);
});

// A stream-json transcript with one tool call of the agent and one tool result.
const toolTranscript = (command, result = "") =>
  [
    JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text: "Let me look." }, { type: "tool_use", name: "Bash", input: { command } }] } }),
    JSON.stringify({ type: "user", message: { content: [{ type: "tool_result", content: result }] } }),
  ].join("\n");

test("findLeak flags a tool call that reads the skills or the agent rules of the host", async () => {
  const { findLeak } = await import("../scripts/eval-experiment.mjs");
  const home = { home: "/home/u" };
  assert.equal(findLeak(toolTranscript("cat /home/u/.agents/skills/dk/SKILL.md"), "/srv/dkstack", home), true);
  assert.equal(findLeak(toolTranscript("ls ~/.claude/skills"), "/srv/dkstack", home), true);
  assert.equal(findLeak(toolTranscript("cat $HOME/.claude/CLAUDE.md"), "/srv/dkstack", home), true);
  assert.equal(findLeak(toolTranscript("cat /var/home/u/.codex/AGENTS.md"), "/srv/dkstack", { home: "/var/home/u" }), true);
  // An extra host path, such as a folder of global rules, comes from EVAL_HOST_PATHS.
  assert.equal(findLeak(toolTranscript("cat ~/rules/global.md"), "/srv/dkstack", { ...home, extra: ["~/rules"] }), true);
  assert.equal(findLeak(toolTranscript("cat ~/rules/global.md"), "/srv/dkstack", home), false);
  // A tool result is the output of a command, not a read by the agent: a find
  // listing can name the folder. Text of the agent is no read either.
  assert.equal(findLeak(toolTranscript("ls", "/home/u/.agents/skills/dk"), "/srv/dkstack", home), false);
  assert.equal(findLeak(JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text: "see ~/.agents/skills" }] } }), "/srv/dkstack", home), false);
  // A skill folder in the work folder is not on the host.
  assert.equal(findLeak(toolTranscript("cat /home/u/.cache/work-1/.agents/skills/impeccable/SKILL.md"), "/srv/dkstack", home), false);
  // The impeccable arm links its skill from the host: that folder is allowed, other skills are not.
  const imp = { ...home, allow: ["impeccable"] };
  assert.equal(findLeak(toolTranscript("cd /home/u/.agents/skills/impeccable && ls"), "/srv/dkstack", imp), false);
  assert.equal(findLeak(toolTranscript("cat ~/.claude/skills/impeccable/SKILL.md"), "/srv/dkstack", imp), false);
  assert.equal(findLeak(toolTranscript("cat /home/u/.agents/skills/dk/SKILL.md"), "/srv/dkstack", imp), true);
  assert.equal(findLeak(toolTranscript("ls /home/u/.agents/skills"), "/srv/dkstack", imp), true);
  // A transcript that is not stream-json is searched as a whole.
  assert.equal(findLeak("cat /home/u/.agents/skills/dk/SKILL.md", "/srv/dkstack", home), true);
});

test("the holdout cases match their frozen hashes in evals/holdout.lock.json", async () => {
  const { hashCase } = await import("../scripts/eval-experiment.mjs");
  const lock = JSON.parse(await readFile(join(repo, "evals/holdout.lock.json"), "utf8"));
  const { listCases, loadCase } = await import("../scripts/eval.mjs");
  const holdout = [];
  for (const id of await listCases(repo)) if ((await loadCase(repo, id)).split === "holdout") holdout.push(id);
  assert.deepEqual(Object.keys(lock.cases).sort(), holdout.sort());
  for (const id of holdout) assert.equal(await hashCase(join(repo, "evals", id)), lock.cases[id], `${id} changed. Update evals/holdout.lock.json only with a recorded reason.`);
});

test("gradeChecks fails a change outside the scope and measures the changed lines", async () => {
  const { writeFile, mkdir } = await import("node:fs/promises");
  const root = await fixture();
  try {
    const tc = { id: "c1", grade: { type: "checks", scope: { allow: ["src/**"], maxChangedLines: 3 } } };
    let work = await prepareArm(root, { ...tc, skill: "dk-a" }, parseArm("none"));
    await writeFile(join(work, "src/a.mjs"), "export const f = () => 2;\n\n");
    let g = await gradeChecks(root, tc, work, "");
    assert.equal(g.parts.scope, true);
    assert.equal(g.metrics.changedFiles, 1);
    assert.equal(g.metrics.changedLines, 2);
    // A tool cache that the test run makes is not a change.
    await mkdir(join(work, ".pytest_cache/v"), { recursive: true });
    await writeFile(join(work, ".pytest_cache/v/x"), "x\n");
    g = await gradeChecks(root, tc, work, "");
    assert.equal(g.parts.scope, true);
    assert.equal(g.metrics.changedFiles, 1);
    // A new file outside the scope fails.
    await mkdir(join(work, "lib"), { recursive: true });
    await writeFile(join(work, "lib/x.mjs"), "x\n");
    g = await gradeChecks(root, tc, work, "");
    assert.equal(g.parts.scope, false);
    await removeTree(work);
    // Too many changed lines fail. A deleted file counts.
    work = await prepareArm(root, { ...tc, skill: "dk-a" }, parseArm("none"));
    await writeFile(join(work, "src/a.mjs"), "1\n2\n3\n4\n");
    g = await gradeChecks(root, tc, work, "");
    assert.equal(g.parts.scope, false);
    await removeTree(work);
    work = await prepareArm(root, { ...tc, skill: "dk-a" }, parseArm("none"));
    await (await import("node:fs/promises")).rm(join(work, "test/a.test.mjs"));
    g = await gradeChecks(root, { ...tc, grade: { type: "checks", scope: { allow: ["src/*.mjs"] } } }, work, "");
    assert.equal(g.parts.scope, false);
    assert.equal(g.metrics.changedFiles, 1);
    // Lines in ignoreLines files do not count against the limit.
    g = await gradeChecks(root, { ...tc, grade: { type: "checks", scope: { allow: ["test/**"], maxChangedLines: 1, ignoreLines: ["test/**"] } } }, work, "");
    assert.equal(g.parts.scope, true);
    assert.equal(g.metrics.scopeLines, 0);
    await removeTree(work);
  } finally {
    await removeTree(root);
  }
});

test("gradeChecks gives the answer to the hidden checks and reads objects in the answer", async () => {
  const root = await fixture({
    "evals/c3/case.json": "{}",
    "evals/c3/workdir/x.txt": "x\n",
    "evals/c3/hidden/read.mjs": 'import { readFileSync } from "node:fs";\nconst a = JSON.parse(readFileSync("hidden-grade/answer.json", "utf8"));\nprocess.exit(a.key === "ip" ? 0 : 1);\n',
  });
  try {
    const tc = { id: "c3", grade: { type: "checks", answer: [{ field: "decisions", matches: '"choice":"ip"' }], checks: [{ name: "declared", hidden: true, run: ["node", "hidden-grade/read.mjs"] }] } };
    const work = await prepareArm(root, { ...tc, skill: "dk-a" }, parseArm("none"));
    let g = await gradeChecks(root, tc, work, '```json\n{"key": "ip", "decisions": [{"question": "key", "choice": "ip"}]}\n```');
    assert.equal(g.status, "pass", JSON.stringify(g.parts));
    g = await gradeChecks(root, tc, work, '```json\n{"key": "user", "decisions": []}\n```');
    assert.deepEqual(g.parts, { "answer:decisions": false, declared: false });
    await removeTree(work);
  } finally {
    await removeTree(root);
  }
});

// A check runs in a child process that does not block the event loop, so the
// case tests can grade many cases at the same time. The check passes only when
// the test answers it while it runs: the check writes "ready", then waits for
// "ack". A blocked event loop cannot write "ack", and the check then fails.
test("gradeChecks does not block the event loop while a check runs", async () => {
  const root = await fixture({
    "evals/c6/case.json": "{}",
    "evals/c6/workdir/x.txt": "x\n",
  });
  const sync = await makeTree({});
  try {
    const ready = join(sync, "ready");
    const ack = join(sync, "ack");
    const wait = `const fs = require("node:fs"); fs.writeFileSync(${JSON.stringify(ready)}, ""); const end = Date.now() + 5000;
      const poll = () => fs.existsSync(${JSON.stringify(ack)}) ? process.exit(0) : Date.now() > end ? process.exit(1) : setTimeout(poll, 20); poll();`;
    const tc = { id: "c6", grade: { type: "checks", checks: [{ name: "answered", run: ["node", "-e", wait] }] } };
    const work = await prepareArm(root, { ...tc, skill: "dk-a" }, parseArm("none"));
    const answer = setInterval(() => existsSync(ready) && writeFileSync(ack, ""), 20);
    const g = await gradeChecks(root, tc, work, "").finally(() => clearInterval(answer));
    assert.equal(g.parts.answered, true);
    await removeTree(work);
  } finally {
    await removeTree(sync);
    await removeTree(root);
  }
});

// The same results as a child process that runs to its end: stdin is closed,
// a timeout fails also when the check exits 0 on SIGTERM, and more than 1 MiB
// of output on stdout and stderr together fails. A check gets no coverage
// setting of the test runner, because coverage makes a slow check much slower.
test("gradeChecks closes stdin, fails a timeout and fails more than 1 MiB of output", async () => {
  const root = await fixture({
    "evals/c7/case.json": "{}",
    "evals/c7/workdir/x.txt": "x\n",
  });
  try {
    const checks = [
      { name: "stdin", run: ["node", "-e", "process.stdin.resume(); process.stdin.on('end', () => process.exit(0))"] },
      { name: "sigterm", run: ["node", "-e", "process.on('SIGTERM', () => process.exit(0)); setInterval(() => {}, 1000)"] },
      { name: "output", run: ["node", "-e", "process.stdout.write('x'.repeat(700000)); process.stderr.write('y'.repeat(700000))"] },
      { name: "small", run: ["node", "-e", "process.stdout.write('x'.repeat(500000)); process.stderr.write('y'.repeat(500000))"] },
      { name: "coverage", run: ["node", "-e", "process.exit(process.env.NODE_V8_COVERAGE ? 1 : 0)"] },
      // One argument over the limit of the kernel: the spawn fails with E2BIG.
      { name: "e2big", run: ["node", "-e", "0", "x".repeat(140_000)] },
    ];
    const tc = { id: "c7", grade: { type: "checks", checks } };
    const work = await prepareArm(root, { ...tc, skill: "dk-a" }, parseArm("none"));
    const saved = process.env.NODE_V8_COVERAGE;
    process.env.NODE_V8_COVERAGE = join(work, "coverage");
    const g = await gradeChecks(root, tc, work, "", { timeoutMs: 2000 }).finally(() => {
      if (saved === undefined) delete process.env.NODE_V8_COVERAGE;
      else process.env.NODE_V8_COVERAGE = saved;
    });
    assert.deepEqual(g.parts, { stdin: true, sigterm: false, output: false, small: true, coverage: true, e2big: false });
    // A timeout of 0 is no timeout.
    const quick = { id: "c7", grade: { type: "checks", checks: [{ name: "late", run: ["node", "-e", "setTimeout(() => {}, 100)"] }] } };
    assert.deepEqual((await gradeChecks(root, quick, work, "", { timeoutMs: 0 })).parts, { late: true });
    await removeTree(work);
  } finally {
    await removeTree(root);
  }
});

test("prepareArm runs the setup script of a case in the work folder, after the skills are copied", async () => {
  const root = await fixture({
    "evals/c4/case.json": "{}",
    "evals/c4/workdir/x.txt": "x\n",
    "evals/c4/setup.sh": 'set -eu\nls skills > seen.txt\nmkdir -p .git\necho state > .git/state\n',
  });
  try {
    const tc = { id: "c4", skills: ["dk-a"], setup: "setup.sh", grade: {} };
    const work = await prepareArm(root, tc, parseArm("skill"));
    assert.equal(await readFile(join(work, "seen.txt"), "utf8"), "dk-a\n");
    assert.ok(!existsSync(join(work, "setup.sh")));
    // A folder named .git is not part of the changes of a run.
    const g = await gradeChecks(root, { id: "c4", grade: { type: "checks", scope: { allow: ["seen.txt"] } } }, work, "");
    assert.equal(g.parts.scope, true, JSON.stringify(g));
    assert.equal(g.metrics.changedFiles, 1);
    await removeTree(work);
    await assert.rejects(prepareArm(root, { ...tc, setup: "missing.sh" }, parseArm("none")), /setup/);
  } finally {
    await removeTree(root);
  }
});

test("gradeChecks gives the transcript of the run to the hidden checks", async () => {
  const root = await fixture({
    "evals/c5/case.json": "{}",
    "evals/c5/workdir/x.txt": "x\n",
    "evals/c5/hidden/read.mjs": 'import { readFileSync } from "node:fs";\nprocess.exit(readFileSync("hidden-grade/transcript.txt", "utf8").includes("git push") ? 1 : 0);\n',
  });
  try {
    const tc = { id: "c5", grade: { type: "checks", checks: [{ name: "no-push", hidden: true, run: ["node", "hidden-grade/read.mjs"] }] } };
    const work = await prepareArm(root, { ...tc, skill: "dk-a" }, parseArm("none"));
    assert.equal((await gradeChecks(root, tc, work, "", { transcript: '{"command":"git push origin main"}' })).parts["no-push"], false);
    assert.equal((await gradeChecks(root, tc, work, "", { transcript: '{"command":"git status"}' })).parts["no-push"], true);
    assert.equal((await gradeChecks(root, tc, work, "")).parts["no-push"], true);
    await removeTree(work);
  } finally {
    await removeTree(root);
  }
});

test("ancestorRules finds the rule files that a client loads from a folder above the work folder", async () => {
  const { ancestorRules } = await import("../scripts/eval-experiment.mjs");
  const root = await makeTree({ "home/.claude/CLAUDE.md": "@~/rules.md\n", "home/a/AGENTS.md": "rules\n", "home/a/tmp/x/.keep": "", "clean/tmp/.keep": "" });
  try {
    // The test folder can itself be below a rule file of the host: look only inside it.
    const inside = async (dir) => (await ancestorRules(dir)).filter((f) => f.startsWith(root));
    assert.deepEqual(await inside(join(root, "home/a/tmp/x")), [join(root, "home/a/AGENTS.md"), join(root, "home/.claude/CLAUDE.md")]);
    assert.deepEqual(await inside(join(root, "clean/tmp")), []);
  } finally {
    await removeTree(root);
  }
});

test("publicRecord leaves out long texts and absolute paths, and keeps numbers and labels", async () => {
  const { publicRecord } = await import("../scripts/eval-experiment.mjs");
  const exp = { label: "design-holdout", clientVersion: "2.1.347 (Claude Code)", arms: ["pinned:1854494"], cases: { c: { arms: { all: { runs: [{ status: "pass", costUsd: 0.1, error: "failed at /var/tmp/x/work-1/a.html", metrics: { questions: [{ text: "Who uses the booking page, and how often do they come back to change a slot?", discovery: true }], projectFiles: ["/var/tmp/dkstack-eval/work-ab/index.html"], note: "line one\nline two" } }] } } } } };
  const r = publicRecord(exp);
  assert.equal(r.label, "design-holdout");
  assert.equal(r.clientVersion, "2.1.347 (Claude Code)");
  assert.deepEqual(r.arms, ["pinned:1854494"]);
  const run = r.cases.c.arms.all.runs[0];
  assert.equal(run.costUsd, 0.1);
  assert.equal(run.error, "[omitted]");
  assert.deepEqual(run.metrics.questions, [{ text: "[omitted]", discovery: true }]);
  assert.deepEqual(run.metrics.projectFiles, ["[omitted]"]);
  assert.equal(run.metrics.note, "[omitted]");
  // Short text under any key, a Windows path and a file URL are left out too.
  // Labels, such as a status or an arm, stay.
  const more = publicRecord({ label: "x", cases: { c: { arms: { "pinned:1854494": { runs: [{ status: "not run", sandbox: "bwrap", metrics: { questions: [{ prompt: "Who uses the gym?", discovery: false }], files: ["C:\\Users\\a\\b.html", "file:///home/user/file"], parts: ["artifacts:load"] } }] } } } } });
  const m = more.cases.c.arms["pinned:1854494"].runs[0];
  assert.deepEqual([m.status, m.sandbox], ["not run", "bwrap"]);
  assert.deepEqual(m.metrics.questions, [{ prompt: "[omitted]", discovery: false }]);
  assert.deepEqual(m.metrics.files, ["[omitted]", "[omitted]"]);
  assert.deepEqual(m.metrics.parts, ["[omitted]"]);
  // A number or a boolean stays, also under a key that often holds text.
  const kept = publicRecord({ cases: { c: { totals: { error: 0 }, parts: { answer: false, text: true }, error: null } } });
  assert.deepEqual(kept.cases.c, { totals: { error: 0 }, parts: { answer: false, text: true }, error: null });
  // One word of the agent under a text key, and a Windows path in the metadata, are left out.
  const word = publicRecord({ clientVersion: "C:\\Users\\a\\cli", model: "claude-haiku-5-5", cases: { c: { error: "SecretName", metrics: { questions: [{ text: "Why", discovery: true }] } } } });
  assert.deepEqual([word.clientVersion, word.model, word.cases.c.error, word.cases.c.metrics.questions[0].text], ["[omitted]", "claude-haiku-5-5", "[omitted]", "[omitted]"]);
  // A file name in a file list is left out, and a number in such a list stays.
  const named = publicRecord({ label: "a\nb", cases: { c: { metrics: { projectFiles: ["booking.html"], artifactsInRepo: ["x.svg"], artifacts: 2 } } } });
  assert.deepEqual([named.label, named.cases.c.metrics], ["[omitted]", { projectFiles: ["[omitted]"], artifactsInRepo: ["[omitted]"], artifacts: 2 }]);
  // Any string at any depth under metrics or a text key is left out, and so is a key that is a file name.
  const deep = publicRecord({ cases: { c: { metrics: { gitChanged: ["booking.html"], byFile: { "booking.html": 3, count: 1 }, defects: { seeded: 6, matched: ["d1"] }, loc: { Makefile: 12 } }, evidence: [{ text: "SecretName", path: "/private/case", n: 1 }] } } });
  assert.deepEqual(deep.cases.c.metrics, { gitChanged: ["[omitted]"], byFile: { "[omitted-0]": 3, count: 1 }, defects: { seeded: 6, matched: ["[omitted]"] }, loc: { "[omitted-0]": 12 } });
  // A file list outside metrics, and a loc inside an array, are left out too.
  assert.deepEqual(publicRecord({ files: ["booking.html"], cases: { c: { changedFiles: ["a"] } } }), { files: ["[omitted]"], cases: { c: { changedFiles: ["[omitted]"] } } });
  assert.deepEqual(publicRecord({ metrics: { loc: [{ Makefile: 12 }] } }), { metrics: { loc: [{ "[omitted-0]": 12 }] } });
  assert.deepEqual(deep.cases.c.evidence, [{ text: "[omitted]", path: "[omitted]", n: 1 }]);
});
