import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { lstat, readlink, rm, symlink, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { makeTree, removeTree, readFile } from "./helpers.mjs";
import { parseArm, armPrompt, prepareArm, runExperiment, comparedCase } from "../scripts/eval-experiment.mjs";
import { listCases, listFiles, loadCase } from "../scripts/eval.mjs";
import { fileURLToPath } from "node:url";

const git = (cwd, ...args) => {
  const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
};

const IMPECCABLE_SKILL = "---\nname: impeccable\ndescription: d\nmetadata:\n  version: 4.13.8\n---\nBody.\n";

// A repository with two committed skills, then changes that are not committed,
// and an Impeccable folder outside it.
async function fixture() {
  const root = await makeTree({
    "skills/dk-a/SKILL.md": "a v1\n",
    "skills/dk-a/references/r.md": "ref\n",
    "skills/dk-a/references/keep.md": "keep\n",
    "skills/dk-b/SKILL.md": "b v1\n",
    "evals/d1/case.json": JSON.stringify({ kind: "design", skills: ["dk-a"], prompt: "Design it.", abAnswer: "Answer in JSON.", grade: { type: "design" } }),
    "evals/d1/workdir/index.html": "<p>x</p>\n",
    "impeccable/SKILL.md": IMPECCABLE_SKILL,
    "impeccable/scripts/impeccable": "#!/bin/sh\n",
    "impeccable/reference/critique.md": "c\n",
    "old-impeccable/SKILL.md": IMPECCABLE_SKILL.replace("4.13.8", "4.12.0"),
  });
  git(root, "init", "-q");
  git(root, "add", "skills", "evals");
  git(root, "commit", "-qm", "init");
  const sha = git(root, "rev-parse", "--short", "HEAD");
  // Changes after the commit: the pinned arm must not see them.
  await writeFile(join(root, "skills/dk-a/SKILL.md"), "a v2\n");
  await writeFile(join(root, "skills/dk-a/new.md"), "new\n");
  await mkdir(join(root, "skills/dk-c"), { recursive: true });
  await writeFile(join(root, "skills/dk-c/SKILL.md"), "c\n");
  return { root, sha };
}

const tc = async (root) => ({ id: "d1", ...JSON.parse(await readFile(join(root, "evals/d1/case.json"), "utf8")) });

async function contents(dir) {
  const out = {};
  for (const f of (await listFiles(join(dir, "skills"))).sort()) out[f] = await readFile(join(dir, "skills", f), "utf8");
  return out;
}

test("parseArm reads the pinned, impeccable and reference-ablation arms and rejects bad ones", () => {
  assert.deepEqual(parseArm("pinned:1854494"), { name: "pinned:1854494", kind: "pinned", sha: "1854494" });
  assert.deepEqual(parseArm("impeccable"), { name: "impeccable", kind: "impeccable", env: { IMPECCABLE_NO_TELEMETRY: "1", DO_NOT_TRACK: "1" } });
  assert.deepEqual(parseArm("minusref:dk-a/references/r.md"), { name: "minusref:dk-a/references/r.md", kind: "minusref", skill: "dk-a", path: "references/r.md" });
  for (const bad of ["pinned:", "pinned:xyz", "pinned:12", "minusref:dk-a", "minusref:dk-a/../x.md", "minusref:dk-a/SKILL.md/..", "minusref:../x/y"]) {
    assert.throws(() => parseArm(bad), /unknown arm/, bad);
  }
});

test("armPrompt gives the new arms the installed-skills intro and the same task", () => {
  const c = { skills: ["dk-a"], prompt: "Do X.", abAnswer: "JSON." };
  for (const a of ["pinned:1854494", "impeccable", "minusref:dk-a/r.md"]) {
    assert.match(armPrompt(c, parseArm(a)), /skills\/ holds the installed skills[\s\S]*Do X\.\n\nJSON\.$/);
  }
});

test("each arm contains exactly its pinned skills", async () => {
  const { root, sha } = await fixture();
  const env = { ...process.env, EVAL_IMPECCABLE_DIR: join(root, "impeccable") };
  const dirs = [];
  const make = async (spec) => {
    const d = await prepareArm(root, await tc(root), parseArm(spec), { env });
    dirs.push(d);
    return d;
  };
  try {
    // all: the current tree, with the changes that are not committed.
    assert.deepEqual(await contents(await make("all")), {
      "dk-a/SKILL.md": "a v2\n",
      "dk-a/new.md": "new\n",
      "dk-a/references/keep.md": "keep\n",
      "dk-a/references/r.md": "ref\n",
      "dk-b/SKILL.md": "b v1\n",
      "dk-c/SKILL.md": "c\n",
    });
    // pinned: the skills of the commit only.
    assert.deepEqual(await contents(await make(`pinned:${sha}`)), {
      "dk-a/SKILL.md": "a v1\n",
      "dk-a/references/keep.md": "keep\n",
      "dk-a/references/r.md": "ref\n",
      "dk-b/SKILL.md": "b v1\n",
    });
    // minusref: the current tree without one reference file.
    assert.deepEqual(Object.keys(await contents(await make("minusref:dk-a/references/r.md"))), ["dk-a/SKILL.md", "dk-a/new.md", "dk-a/references/keep.md", "dk-b/SKILL.md", "dk-c/SKILL.md"]);
    // impeccable: Impeccable only, and the path that its text names.
    const imp = await make("impeccable");
    assert.deepEqual(await contents(imp), { "impeccable/SKILL.md": IMPECCABLE_SKILL, "impeccable/reference/critique.md": "c\n", "impeccable/scripts/impeccable": "#!/bin/sh\n" });
    assert.ok((await lstat(join(imp, ".agents/skills/impeccable"))).isSymbolicLink());
    assert.equal(await readlink(join(imp, ".agents/skills/impeccable")), "../../skills/impeccable");
    assert.ok(existsSync(join(imp, ".agents/skills/impeccable/SKILL.md")));
    assert.ok(existsSync(join(imp, "index.html")));
  } finally {
    for (const d of dirs) await removeTree(d);
    await removeTree(root);
  }
});

test("an arm that cannot be made exactly stops the run", async () => {
  const { root } = await fixture();
  try {
    const c = await tc(root);
    await assert.rejects(prepareArm(root, c, parseArm("pinned:abcdef1"), { env: process.env }), /pinned/);
    await assert.rejects(prepareArm(root, c, parseArm("minusref:dk-a/references/none.md")), /minusref/);
    await assert.rejects(prepareArm(root, c, parseArm("impeccable"), { env: { EVAL_IMPECCABLE_DIR: join(root, "old-impeccable") } }), /4\.13\.8/);
    await assert.rejects(prepareArm(root, c, parseArm("impeccable"), { env: { EVAL_IMPECCABLE_DIR: join(root, "nothing") } }), /Impeccable/);
    await assert.rejects(prepareArm(root, c, parseArm("impeccable"), { env: { HOME: join(root, "nohome") } }), /Impeccable/);
  } finally {
    await removeTree(root);
  }
});

test("the impeccable arm runs with telemetry off, and a browser case gets the screenshot command", async () => {
  const { root } = await fixture();
  const seen = [];
  const runner = async ({ env }) => {
    const dir = env.PATH.split(":")[0];
    seen.push({ telemetry: env.IMPECCABLE_NO_TELEMETRY, track: env.DO_NOT_TRACK, shot: existsSync(join(dir, "screenshot")), tool: dir });
    return { ok: true, answer: "done", transcript: "t", tokens: { input: 1, output: 1, cacheRead: 0, cacheCreate: 0 } };
  };
  try {
    await writeFile(join(root, "evals/d1/case.json"), JSON.stringify({ ...(await tc(root)), id: undefined, browser: true }));
    const env = { ...process.env, EVAL_IMPECCABLE_DIR: join(root, "impeccable") };
    delete env.IMPECCABLE_NO_TELEMETRY;
    delete env.DO_NOT_TRACK;
    const exp = await runExperiment({ root, cases: ["d1"], arms: ["impeccable", "all"], runs: 1, runner, label: "t", env });
    const runs = [...seen];
    assert.equal(runs.length, 2);
    assert.deepEqual(runs.map((r) => `${r.telemetry}/${r.track}`).sort(), ["1/1", "undefined/undefined"]);
    assert.ok(runs.every((r) => r.shot && !r.tool.startsWith(root)));
    assert.ok(runs.every((r) => !existsSync(r.tool)), "the tool folder is removed after the run");
    assert.ok(exp.cases.d1.arms.impeccable);
    await writeFile(join(root, "evals/d1/case.json"), JSON.stringify({ ...(await tc(root)), id: undefined, browser: false }));
    seen.length = 0;
    await runExperiment({ root, cases: ["d1"], arms: ["all"], runs: 1, runner, label: "t2", env });
    assert.equal(seen[0].shot, false);
  } finally {
    await rm(join(root, "dist"), { recursive: true, force: true });
    await removeTree(root);
  }
});

test("parseArgs reads the judge of the design grade parts", async () => {
  const { parseArgs } = await import("../scripts/eval-experiment.mjs");
  const o = parseArgs(["--grade-judge", "codex", "--judge-model", "j1", "--arms", "impeccable,pinned:1854494,minusref:dk-a/r.md"]);
  assert.equal(o.gradeJudgeClient, "codex");
  assert.equal(o.judgeModel, "j1");
  assert.deepEqual(o.arms, ["impeccable", "pinned:1854494", "minusref:dk-a/r.md"]);
  assert.throws(() => parseArgs(["--grade-judge", "bogus"]), /grade-judge/);
});

test("the impeccable arm of a case with turns watches for the decision page", async () => {
  const { root } = await fixture();
  try {
    await writeFile(join(root, "evals/d1/case.json"), JSON.stringify({ ...(await tc(root)), id: undefined, turns: ["the first"] }));
    const env = { ...process.env, EVAL_IMPECCABLE_DIR: join(root, "impeccable") };
    let calls = 0;
    const runner = async () => (calls++, { ok: true, answer: "a", tokens: { input: 1, output: 1, cacheRead: 0, cacheCreate: 0 } });
    const exp = await runExperiment({ root, cases: ["d1"], arms: ["impeccable"], runs: 1, runner, label: "t3", env });
    assert.equal(calls, 2);
    assert.deepEqual(exp.cases.d1.arms.impeccable.runs[0].channels, ["text"]);
  } finally {
    await removeTree(root);
  }
});

test("the CLI keeps only the cases of a kind, and the experiment records the kind", async () => {
  const { root } = await fixture();
  try {
    await mkdir(join(root, "evals/o1/workdir"), { recursive: true });
    await writeFile(join(root, "evals/o1/case.json"), JSON.stringify({ skill: "dk-a", prompt: "p", grade: { type: "files" } }));
    await writeFile(join(root, "bin-agent"), "#!/bin/sh\ncat >/dev/null\nprintf 'done'\n");
    const { chmod } = await import("node:fs/promises");
    await chmod(join(root, "bin-agent"), 0o755);
    const script = new URL("../scripts/eval-experiment.mjs", import.meta.url).pathname;
    const r = spawnSync(process.execPath, [script, "--root", root, "--client", "command", "--command", join(root, "bin-agent"), "--kind", "design", "--arms", "none", "--label", "k"], { encoding: "utf8" });
    assert.match(r.stdout, /d1 none/);
    assert.doesNotMatch(r.stdout, /o1/);
    const exp = JSON.parse(await readFile(join(root, "dist/evals/k/experiment.json"), "utf8"));
    assert.equal(exp.cases.d1.kind, "design");
  } finally {
    await removeTree(root);
  }
});

test("a browser case names the screenshot command with the same sentence in each arm", () => {
  const c = { skills: ["dk-a"], prompt: "Do X.", abAnswer: "JSON.", browser: true };
  const note = /The command screenshot <file or url> <width> <out\.png> \[--dark\] \[--height <px>\] renders a page/;
  const sentences = ["none", "all", "impeccable", "pinned:1854494"].map((a) => {
    const p = armPrompt(c, parseArm(a));
    assert.match(p, note);
    assert.match(p, /Do X\.\n\nJSON\.$/);
    return p.split("\n\n")[0].match(/The command screenshot[^\n]*$/)[0];
  });
  assert.equal(new Set(sentences).size, 1);
  assert.doesNotMatch(armPrompt({ ...c, browser: false }, parseArm("none")), /screenshot/);
});

test("a design run that leaks runs again, up to 2 times, and records it", async () => {
  const { root } = await fixture();
  try {
    let calls = 0;
    const tokens = { input: 1, output: 1, cacheRead: 0, cacheCreate: 0 };
    // The first attempt reads the repository, the second does not.
    const runner = async () => (calls++, { ok: true, answer: "a", costUsd: 1, tokens, transcript: calls === 1 ? `cat ${root}/skills/x` : "clean" });
    let exp = await runExperiment({ root, cases: ["d1"], arms: ["all"], runs: 1, runner, label: "lk" });
    let run = exp.cases.d1.arms.all.runs[0];
    assert.deepEqual([calls, run.leak, run.leakReruns, run.rerunCostUsd, exp.totalCostUsd], [2, false, 1, 1, 2]);
    calls = 0;
    exp = await runExperiment({ root, cases: ["d1"], arms: ["all"], runs: 1, runner: async () => (calls++, { ok: true, answer: "a", tokens, transcript: root }), label: "lk2" });
    run = exp.cases.d1.arms.all.runs[0];
    assert.deepEqual([calls, run.leak, run.leakReruns], [3, true, 2]);
  } finally {
    await removeTree(root);
  }
});

test("a design run that fails with no token usage also runs again, and every attempt costs", async () => {
  const { root } = await fixture();
  try {
    let calls = 0;
    const runner = async () => (calls++, { ok: false, error: "boom", costUsd: 0.5 });
    const exp = await runExperiment({ root, cases: ["d1"], arms: ["all"], runs: 1, runner, label: "fu" });
    const run = exp.cases.d1.arms.all.runs[0];
    assert.deepEqual([calls, run.status, run.usageReruns, run.rerunCostUsd, exp.totalCostUsd], [3, "error", 2, 1, 1.5]);
  } finally {
    await removeTree(root);
  }
});

test("the diff of a run has relative paths and leaves out the tool state of an arm", async () => {
  const { root } = await fixture();
  try {
    const env = { ...process.env, EVAL_IMPECCABLE_DIR: join(root, "impeccable") };
    const runner = async ({ workdir }) => {
      await mkdir(join(workdir, ".impeccable/questions"), { recursive: true });
      await writeFile(join(workdir, ".impeccable/questions/k.state.json"), "{}");
      await writeFile(join(workdir, "index.html"), "<p>changed</p>\n");
      return { ok: true, answer: "a", transcript: "t", tokens: { input: 1, output: 1, cacheRead: 0, cacheCreate: 0 } };
    };
    await runExperiment({ root, cases: ["d1"], arms: ["impeccable"], runs: 1, runner, label: "df", env });
    const diff = await readFile(join(root, "dist/evals/df/d1/impeccable-1.diff"), "utf8");
    assert.match(diff, /^diff --git a\/index\.html b\/index\.html$/m);
    assert.doesNotMatch(diff, /impeccable|\.agents|questions/);
    assert.doesNotMatch(diff, new RegExp(root.slice(1)));
  } finally {
    await removeTree(root);
  }
});

test("the diff of a run shows no deletion of tool state that the fixture has", async () => {
  const { root } = await fixture();
  try {
    await mkdir(join(root, "evals/d1/workdir/.impeccable"), { recursive: true });
    await writeFile(join(root, "evals/d1/workdir/.impeccable/design.json"), "{}\n");
    const runner = async () => ({ ok: true, answer: "a", transcript: "t", tokens: { input: 1, output: 1, cacheRead: 0, cacheCreate: 0 } });
    await runExperiment({ root, cases: ["d1"], arms: ["none"], runs: 1, runner, label: "keep" });
    assert.doesNotMatch(await readFile(join(root, "dist/evals/keep/d1/none-1.diff"), "utf8"), /design\.json/);
  } finally {
    await removeTree(root);
  }
});

test("the impeccable arm copies the skill files when the skill folder is a symlink", async () => {
  const { root } = await fixture();
  try {
    // A host install is often a symlink, for example ~/.claude/skills/impeccable -> ~/.agents/skills/impeccable.
    await symlink(join(root, "impeccable"), join(root, "linked-impeccable"));
    const c = await tc(root);
    const env = { ...process.env, EVAL_IMPECCABLE_DIR: join(root, "linked-impeccable") };
    const work = await prepareArm(root, c, parseArm("impeccable"), { env });
    try {
      const st = await lstat(join(work, "skills/impeccable"));
      assert.ok(st.isDirectory() && !st.isSymbolicLink());
      assert.ok(existsSync(join(work, "skills/impeccable/reference/critique.md")));
    } finally {
      await removeTree(work);
    }
  } finally {
    await removeTree(root);
  }
});

test("linksOutside names the links that leave the folder", async () => {
  const { linksOutside } = await import("../scripts/eval-experiment.mjs");
  const root = await makeTree({ "w/a/f.txt": "x", "other/g.txt": "y" });
  try {
    await symlink("../a/f.txt", join(root, "w/a/in"));
    await mkdir(join(root, "w/b"));
    await symlink(join(root, "other"), join(root, "w/b/out"));
    assert.deepEqual(await linksOutside(join(root, "w")), ["b/out"]);
  } finally {
    await removeTree(root);
  }
});

test("the impeccable arm keeps .agents out of the setup commit and out of the result copy", async () => {
  const { root } = await fixture();
  try {
    await writeFile(join(root, "evals/d1/setup.sh"), "set -eu\ngit init -q\nprintf 'skills/\\n' >> .git/info/exclude\ngit -c user.name=t -c user.email=t@t -c commit.gpgsign=false add -A\ngit -c user.name=t -c user.email=t@t -c commit.gpgsign=false commit -qm init\n");
    const c = { ...(await tc(root)), setup: "setup.sh" };
    const env = { ...process.env, EVAL_IMPECCABLE_DIR: join(root, "impeccable") };
    const work = await prepareArm(root, c, parseArm("impeccable"), { env });
    try {
      const tracked = spawnSync("git", ["ls-files"], { cwd: work, encoding: "utf8" }).stdout;
      assert.doesNotMatch(tracked, /\.agents|skills\//);
      assert.equal(spawnSync("git", ["status", "--porcelain"], { cwd: work, encoding: "utf8" }).stdout, "");
      assert.match(await readFile(join(work, ".git/info/exclude"), "utf8"), /^\.agents\/$/m);
      assert.ok(existsSync(join(work, ".agents/skills/impeccable/SKILL.md")));
      const { gradeChecks } = await import("../scripts/eval-experiment.mjs");
      const g = await gradeChecks(root, { id: "d1", grade: { type: "checks", checks: [{ name: "no-agents", run: ["node", "-e", "process.exit(require('fs').existsSync('.agents') ? 1 : 0)"] }] } }, work, "");
      assert.equal(g.parts["no-agents"], true);
    } finally {
      await removeTree(work);
    }
  } finally {
    await removeTree(root);
  }
});

test("the experiment records the rubric, source, surface and platform of a case", async () => {
  const { root } = await fixture();
  try {
    await writeFile(join(root, "evals/d1/case.json"), JSON.stringify({ ...(await tc(root)), id: undefined, source: "UC-1", surface: "operate", platform: "web", grade: { type: "design", rubric: ["fit"] } }));
    const exp = await runExperiment({ root, cases: ["d1"], arms: ["none"], runs: 1, runner: async () => ({ ok: true, answer: "a", tokens: { input: 1, output: 1, cacheRead: 0, cacheCreate: 0 } }), label: "rec" });
    const c = exp.cases.d1;
    assert.deepEqual([c.rubric, c.source, c.surface, c.platform, c.compare], [["fit"], "UC-1", "operate", "web", true]);
    await writeFile(join(root, "evals/d1/case.json"), JSON.stringify({ ...(await tc(root)), id: undefined, compare: false }));
    const off = await runExperiment({ root, cases: ["d1"], arms: ["none"], runs: 1, runner: async () => ({ ok: true, answer: "a", tokens: { input: 1, output: 1, cacheRead: 0, cacheCreate: 0 } }), label: "rec" });
    assert.equal(off.cases.d1.compare, false);
  } finally {
    await removeTree(root);
  }
});

test("a route case and a case with compare: false stay out of the arm comparison", () => {
  assert.equal(comparedCase({ grade: { type: "design" } }), true);
  assert.equal(comparedCase({ grade: { type: "route", primary: "dk-a" } }), false);
  assert.equal(comparedCase({ compare: false, grade: { type: "design" } }), false);
});

test("each route case of evals/ is left out of the arm comparison", async () => {
  const repo = fileURLToPath(new URL("..", import.meta.url));
  const route = [];
  for (const id of await listCases(repo)) if (/^route-/.test(id)) route.push([id, comparedCase(await loadCase(repo, id))]);
  assert.ok(route.length >= 13);
  assert.deepEqual(route.filter(([, c]) => c), []);
});
