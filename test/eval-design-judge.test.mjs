import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmod, mkdir, readdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeTree, removeTree, readFile } from "./helpers.mjs";
import { RUBRIC, makePackets, rubricPrompt, parseJudgment, judgePackets, unblindDesign, spearman, calibrate, runCodex, gradeJudge } from "../scripts/eval-design-judge.mjs";

const script = fileURLToPath(new URL("../scripts/eval-design-judge.mjs", import.meta.url));
const okJson = (data) => "Scored.\n```json\n" + JSON.stringify(data) + "\n```";

// An experiment folder with two arms of one case, a leak run and an error run.
function fixture() {
  const run = (n, extra = {}) => ({ run: n, status: "pass", tokens: null, ...extra });
  const exp = {
    label: "x",
    arms: ["impeccable", "all"],
    cases: {
      v1: { arms: { impeccable: { runs: [run(1), run(2, { leak: true })] }, all: { runs: [run(1), run(2, { status: "error" }), run(3, { status: "fail" })] } } },
      v2: { arms: { all: { runs: [run(1)] } } },
    },
  };
  return makeTree({
    "evals/v1/case.json": JSON.stringify({ kind: "design", skills: ["dk-a"], prompt: "Design the settings page.", turns: ["dense"], grade: { type: "design", rubric: ["hierarchy", "states"] } }),
    "dist/evals/x/experiment.json": JSON.stringify(exp),
    "evals/v2/case.json": JSON.stringify({ kind: "design", skills: ["dk-a"], prompt: "Critique it.", grade: { type: "design" } }),
    "dist/evals/x/v2/all-1.answer.txt": "no rubric",
    "dist/evals/x/v1/all-3.answer.txt": "failed",
    "dist/evals/x/v1/impeccable-1.answer.txt": "I used the impeccable skill. See SKILL.md.",
    "dist/evals/x/v1/impeccable-1.diff": "diff --git a/x b/x\n+dk-build\ndiff --git a/.impeccable/questions/k.log b/.impeccable/questions/k.log\n+state\ndiff --git a/.agents/skills/impeccable b/.agents/skills/impeccable\n+link\n",
    "dist/evals/x/v1/impeccable-1/screenshots/1-impeccable-mock.html-375.png": "png375",
    "dist/evals/x/v1/impeccable-1/screenshots/w1-index.html-768.png": "w768",
    "dist/evals/x/v1/impeccable-1/screenshots/w2-site-b.html-768.png": "w2",
    "dist/evals/x/v1/impeccable-1/screenshots/1-impeccable-mock.html-1280-dark.png": "png1280d",
    "dist/evals/x/v1/all-1.answer.txt": "Done with dkstack.",
    "dist/evals/x/v1/all-1.diff": "",
    "dist/evals/x/v1/impeccable-2.answer.txt": "leak",
    "dist/evals/x/v1/all-2.answer.txt": "error",
  });
}

test("the rubric has the seven items of evals/DESIGN.md", () => {
  assert.deepEqual(Object.keys(RUBRIC), ["hierarchy", "consistency", "fit", "states", "accessibility", "distinct", "alternatives"]);
});

test("makePackets writes blind packets with random ids, no arm names, and the key apart", async () => {
  const root = await fixture();
  try {
    const dir = join(root, "dist/evals/x");
    const { out, key } = await makePackets(root, dir, { seed: 3 });
    assert.equal(out, join(dir, "judge-packets"));
    const ids = (await readdir(out)).sort();
    assert.equal(ids.length, 2);
    assert.ok(ids.every((id) => /^[0-9a-f]{8}$/.test(id)));
    assert.deepEqual(Object.values(key).map((k) => `${k.case}/${k.arm}/${k.run}`).sort(), ["v1/all/1", "v1/impeccable/1"]);
    assert.ok(existsSync(join(dir, "judge-packets.key.json")));
    const imp = Object.keys(key).find((k) => key[k].arm === "impeccable");
    const files = (await readdir(join(out, imp))).sort();
    assert.deepEqual(files, ["answer.md", "diff.txt", "screenshots", "task.md"]);
    assert.deepEqual((await readdir(join(out, imp, "screenshots"))).sort(), ["s1-1280-dark.png", "s1-375.png", "sw1-768.png", "sw2-768.png"]);
    const all = [await readFile(join(out, imp, "answer.md"), "utf8"), await readFile(join(out, imp, "diff.txt"), "utf8"), await readFile(join(out, imp, "task.md"), "utf8")].join("\n");
    assert.doesNotMatch(all, /impeccable|dkstack|SKILL\.md|dk-build|questions|\.agents/i);
    assert.match(await readFile(join(out, imp, "diff.txt"), "utf8"), /^diff --git a\/x b\/x/);
    const task = await readFile(join(out, imp, "task.md"), "utf8");
    assert.match(task, /Design the settings page\./);
    assert.match(task, /dense/);
    assert.match(task, /hierarchy/);
    assert.doesNotMatch(task, /distinct/);
    // The same seed gives the same ids.
    const again = await makePackets(root, dir, { seed: 3, out: join(root, "p2") });
    assert.deepEqual(Object.keys(again.key).sort(), Object.keys(key).sort());
  } finally {
    await removeTree(root);
  }
});

test("rubricPrompt names each item and each screenshot, and parseJudgment checks the scores", () => {
  const p = rubricPrompt(["hierarchy", "states"], ["screenshots/s1-375.png"]);
  assert.match(p, /hierarchy/);
  assert.match(p, /screenshots\/s1-375\.png/);
  assert.match(p, /"scores"/);
  assert.deepEqual(parseJudgment(okJson({ scores: { hierarchy: 4, states: "5" } }), ["hierarchy", "states"]), { scores: { hierarchy: 4, states: 5 } });
  assert.equal(parseJudgment(okJson({ scores: { hierarchy: 4 } }), ["hierarchy", "states"]), null);
  assert.equal(parseJudgment(okJson({ scores: { hierarchy: 6, states: 1 } }), ["hierarchy", "states"]), null);
  assert.equal(parseJudgment(okJson({ scores: { hierarchy: 2.5, states: 1 } }), ["hierarchy", "states"]), null);
  assert.equal(parseJudgment("none", ["hierarchy"]), null);
});

test("judgePackets scores each packet with a read-only judge, and unblind maps the scores back", async () => {
  const root = await fixture();
  try {
    const dir = join(root, "dist/evals/x");
    const { out, key } = await makePackets(root, dir, { seed: 1 });
    const seen = [];
    const runner = async (o) => {
      seen.push(o);
      return seen.length === 1 ? { ok: true, answer: okJson({ scores: { hierarchy: 4, states: 2 } }) } : { ok: true, answer: "unclear" };
    };
    const scores = await judgePackets(out, { runner, client: "claude", name: "j1" });
    assert.equal(Object.keys(scores).length, 1);
    assert.deepEqual(seen[0].tools, ["Read"]);
    assert.ok(!seen[0].workdir.startsWith(root) && !existsSync(seen[0].workdir), "the judge works in a temp copy that is removed");
    assert.ok(Array.isArray(seen[0].images));
    assert.ok(existsSync(`${out}.scores-j1.json`));
    const judgments = unblindDesign(key, { j1: scores });
    assert.equal(judgments.length, 1);
    assert.deepEqual(Object.keys(judgments[0]).sort(), ["arm", "case", "judge", "run", "scores"]);
    assert.equal(judgments[0].judge, "j1");
    assert.throws(() => unblindDesign(key, { j1: { nope: { scores: {} } } }), /unknown packet/);
  } finally {
    await removeTree(root);
  }
});

test("spearman uses average ranks, and calibrate gives the agreement and the A/A difference", () => {
  assert.equal(spearman([1, 2, 3, 4], [10, 20, 30, 40]), 1);
  assert.equal(spearman([1, 2, 3, 4], [4, 3, 2, 1]), -1);
  assert.ok(Math.abs(spearman([1, 2, 2, 3], [1, 2, 3, 4]) - 0.9487) < 0.001);
  assert.equal(spearman([1], [1]), null);
  assert.equal(spearman([1, 1], [1, 2]), null);
  const j = (judge, c, arm, scores) => ({ judge, case: c, arm, run: 1, scores });
  const judgments = [
    j("a", "c1", "all", { hierarchy: 5, states: 3 }), j("b", "c1", "all", { hierarchy: 4 }),
    j("a", "c2", "all", { hierarchy: 2 }), j("b", "c2", "all", { hierarchy: 1 }),
    j("a", "c3", "all", { hierarchy: 3 }), j("b", "c3", "all", { hierarchy: 3 }),
  ];
  const r = calibrate(judgments, "a", "b");
  assert.equal(r.cases, 3);
  assert.equal(r.spearman, 1);
  assert.ok(Math.abs(r.meanAbsDiff - 0 - (0 + 1 + 0) / 3) < 1e-9);
  assert.equal(r.spearmanPass, true);
  assert.equal(r.aaPass, false);
  assert.equal(calibrate([], "a", "b").spearmanPass, false);
});

test("runCodex runs codex exec read-only with each image and reads the last message", async () => {
  const dir = await makeTree({ "a.png": "x" });
  try {
    const bin = join(dir, "codex");
    await writeFile(bin, `#!/bin/sh
echo "$@" > ${join(dir, "args.txt")}
cat > ${join(dir, "stdin.txt")}
out=""
while [ $# -gt 0 ]; do case "$1" in -o) out="$2"; shift;; esac; shift; done
printf 'the answer' > "$out"
echo '{"type":"turn.completed","usage":{"input_tokens":5,"cached_input_tokens":2,"output_tokens":3}}'
`);
    await chmod(bin, 0o755);
    const r = await runCodex({ workdir: dir, prompt: "judge this", images: [join(dir, "a.png")], model: "m1", env: { ...process.env, EVAL_CODEX_BIN: bin } });
    assert.deepEqual({ ok: r.ok, answer: r.answer, tokens: r.tokens }, { ok: true, answer: "the answer", tokens: { input: 3, output: 3, cacheRead: 2, cacheCreate: 0 } });
    const args = await readFile(join(dir, "args.txt"), "utf8");
    assert.match(args, /^exec /);
    assert.match(args, /--sandbox read-only/);
    assert.match(args, /--ephemeral/);
    assert.match(args, /--skip-git-repo-check/);
    assert.match(args, /--image=.*a\.png/);
    assert.match(args, /-m m1/);
    assert.equal(await readFile(join(dir, "stdin.txt"), "utf8"), "judge this");
    await writeFile(bin, "#!/bin/sh\nexit 3\n");
    assert.equal((await runCodex({ workdir: dir, prompt: "p", env: { ...process.env, EVAL_CODEX_BIN: bin } })).ok, false);
    assert.equal((await runCodex({ workdir: dir, prompt: "p", env: { ...process.env, EVAL_CODEX_BIN: join(dir, "none") } })).notRun, true);
  } finally {
    await removeTree(dir);
  }
});

test("gradeJudge asks for the defect matching and the question classes, and reads the JSON", async () => {
  const prompts = [];
  const runner = async ({ prompt, tools }) => {
    prompts.push({ prompt, tools });
    return { ok: true, answer: prompt.includes("seeded") ? okJson({ matched: ["d1"], falsePositives: 1 }) : okJson({ questions: [{ text: "who?", needed: true, discovery: true, answered: false }] }) };
  };
  const judge = gradeJudge({ runner, client: "claude" });
  const d = await judge({ kind: "defects", testCase: { prompt: "Review it." }, findings: [{ element: "Save" }], defects: [{ id: "d1", element: "Save", type: "contrast" }] });
  assert.deepEqual(d, { matched: ["d1"], falsePositives: 1 });
  assert.match(prompts[0].prompt, /Save/);
  // AC-015 (owner, v0.5): only a P0 to P2 finding can be a false positive. AC-014 counts each severity.
  assert.doesNotMatch(prompts[0].prompt, /P3 finding/);
  await judge({ kind: "defects", testCase: { prompt: "Check it." }, findings: [], defects: [], ignoreP3: true });
  assert.match(prompts.at(-1).prompt, /A P3 finding is never a false positive/);
  assert.deepEqual(prompts[0].tools, []);
  const q = await judge({ kind: "questions", testCase: { prompt: "Make a site." }, answer: "Who is it for?", discovery: "required" });
  assert.deepEqual(q, { questions: [{ text: "who?", needed: true, discovery: true, answered: false }] });
  const bad = gradeJudge({ runner: async () => ({ ok: false, error: "x" }) });
  assert.equal(await bad({ kind: "defects", testCase: {}, findings: [], defects: [] }), null);
  const fixture = [{ path: "src/app.css", text: ".save { color: #aaa; }" }];
  await judge({ kind: "defects", testCase: { prompt: "Review it." }, findings: [], defects: [], fixture });
  assert.match(prompts.at(-1).prompt, /src\/app\.css[\s\S]*\.save \{ color: #aaa; \}/);
  for (const fp of [1.5, -1, "two", null]) {
    const j = gradeJudge({ runner: async () => ({ ok: true, answer: okJson({ matched: ["d1"], falsePositives: fp }) }) });
    assert.equal(await j({ kind: "defects", testCase: {}, findings: [], defects: [] }), null, String(fp));
  }
  const badIds = gradeJudge({ runner: async () => ({ ok: true, answer: okJson({ matched: [1], falsePositives: 0 }) }) });
  assert.equal(await badIds({ kind: "defects", testCase: {}, findings: [], defects: [] }), null);
  const odd = gradeJudge({ runner: async () => ({ ok: true, answer: okJson({ other: 1 }) }) });
  assert.equal(await odd({ kind: "questions", testCase: {}, answer: "" }), null);
});

test("gradeJudge asks again once when the reply is not valid", async () => {
  // A client error or a reply with no JSON is not a judgment: one more try, then null.
  let calls = 0;
  const flaky = gradeJudge({ runner: async () => (++calls === 1 ? { ok: false, error: "timeout" } : { ok: true, answer: okJson({ questions: [] }) }) });
  assert.deepEqual(await flaky({ kind: "questions", testCase: {}, answer: "" }), { questions: [] });
  assert.equal(calls, 2);
  calls = 0;
  const broken = gradeJudge({ runner: async () => (calls++, { ok: true, answer: "no json" }) });
  assert.equal(await broken({ kind: "questions", testCase: {}, answer: "" }), null);
  assert.equal(calls, 2);
});

test("the CLI makes packets, judges them with a command client, unblinds and calibrates", async () => {
  const root = await fixture();
  try {
    const dir = join(root, "dist/evals/x");
    const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
    let r = run("packets", dir, "--root", root, "--seed", "2");
    assert.equal(r.status, 0, r.stderr);
    const out = join(dir, "judge-packets");
    await mkdir(join(root, "bin"));
    const judge = join(root, "bin/judge");
    await writeFile(judge, `#!/bin/sh\ncat >/dev/null\nprintf '\`\`\`json\\n{"scores": {"hierarchy": 3, "states": 4}}\\n\`\`\`\\n'\n`);
    await chmod(judge, 0o755);
    for (const name of ["a", "b"]) {
      r = run("judge", out, "--client", "command", "--command", judge, "--name", name);
      assert.equal(r.status, 0, r.stderr);
    }
    r = run("unblind", `${out}.key.json`, `${out}.scores-a.json`, `${out}.scores-b.json`, "--out", join(root, "j.json"));
    assert.equal(r.status, 0, r.stderr);
    const judgments = JSON.parse(await readFile(join(root, "j.json"), "utf8"));
    assert.equal(judgments.length, 4);
    r = run("calibrate", join(root, "j.json"), "--a", "a", "--b", "b");
    assert.equal(r.status, 1);
    assert.match(r.stdout, /Spearman/);
    for (const bad of [[], ["packets"], ["judge", out], ["judge", out, "--name", "x", "--bogus"], ["unblind", "k.json"], ["calibrate", "j.json"], ["packets", dir, "--seed"]]) {
      assert.equal(run(...bad).status, 2, bad.join(" "));
    }
  } finally {
    await removeTree(root);
  }
});

test("makeRanking writes a blind ranking sheet of visual holdout cases, a ranks template and a key apart", async () => {
  const { makeRanking } = await import("../scripts/eval-design-judge.mjs");
  const files = {};
  const cases = {};
  for (let i = 0; i < 11; i++) {
    const id = `h${i}`;
    files[`evals/${id}/case.json`] = JSON.stringify({ kind: "design", split: "holdout", visual: i !== 10, skills: ["dk-a"], prompt: `Task ${i}.`, grade: { type: "design" } });
    cases[id] = { split: "holdout", kind: "design", arms: {} };
    for (const arm of ["all", "impeccable"]) {
      cases[id].arms[arm] = { runs: [{ run: 1, status: "error" }, { run: 2, status: "pass" }] };
      files[`dist/evals/x/${id}/${arm}-2/screenshots/1-${arm}.html-375.png`] = `${id}-${arm}`;
    }
  }
  // An ungraded run with partial screenshots is not shown: run 2 is.
  cases.h0.arms.impeccable.runs[0].status = "ungraded";
  files["dist/evals/x/h0/impeccable-1/screenshots/1-impeccable.html-375.png"] = "partial";
  // h9 has a screenshot in one arm only. By default a case needs 2 rendered
  // arms. With minRendered 1, the other letter shows no rendered artifact.
  // h8 has no screenshot in any arm: it is always left out.
  delete files["dist/evals/x/h9/all-2/screenshots/1-all.html-375.png"];
  for (const arm of ["all", "impeccable"]) delete files[`dist/evals/x/h8/${arm}-2/screenshots/1-${arm}.html-375.png`];
  files["dist/evals/x/experiment.json"] = JSON.stringify({ arms: ["all", "impeccable"], cases });
  const root = await makeTree(files);
  try {
    const dir = join(root, "dist/evals/x");
    let r = await makeRanking(root, dir, { seed: 4 });
    assert.equal(r.cases.length, 8);
    assert.ok(!r.cases.includes("h9") && !r.cases.includes("h8") && !r.cases.includes("h10"));
    const out = join(dir, "owner-ranking");
    let key = JSON.parse(await readFile(`${out}.key.json`, "utf8"));
    const refOf = (id) => Object.keys(key).find((ref) => key[ref].case === id);
    const template = JSON.parse(await readFile(join(out, "ranks.json"), "utf8"));
    // The sheet and the template name each case by a neutral number, not by its id.
    assert.ok(Object.keys(template).every((ref) => /^case-\d{2}$/.test(ref)));
    assert.deepEqual(template[refOf("h0")], { A: null, B: null });
    assert.deepEqual(Object.entries(key[refOf("h0")]).filter(([l]) => l !== "case").map(([, arm]) => arm).sort(), ["all", "impeccable"]);
    const sheet = await readFile(join(out, "sheet.md"), "utf8");
    assert.match(sheet, /Task 0\./);
    assert.doesNotMatch(sheet, /\bh\d+\b|impeccable|all-2/);
    const label = Object.keys(key[refOf("h0")]).find((l) => key[refOf("h0")][l] === "impeccable");
    assert.equal(await readFile(join(out, refOf("h0"), label, "s1-375.png"), "utf8"), "h0-impeccable");
    assert.ok(!existsSync(join(out, "key.json")));
    assert.equal(r.enough, false);
    r = await makeRanking(root, dir, { seed: 4, minRendered: 1 });
    assert.equal(r.cases.length, 9);
    key = JSON.parse(await readFile(`${out}.key.json`, "utf8"));
    const missing = Object.keys(key[refOf("h9")]).find((l) => key[refOf("h9")][l] === "all");
    assert.match(await readFile(join(out, "sheet.md"), "utf8"), new RegExp(`- ${missing}: no rendered artifact`));
    const cli = spawnSync(process.execPath, [script, "ranking", dir, "--root", root, "--arms", "all,impeccable"], { encoding: "utf8" });
    assert.equal(cli.status, 1, cli.stderr);
    assert.match(cli.stdout, /8 case\(s\)/);
    await mkdir(join(dir, "h8/all-2/screenshots"), { recursive: true });
    await writeFile(join(dir, "h8/all-2/screenshots/1-all.html-375.png"), "x");
    await mkdir(join(dir, "h8/impeccable-2/screenshots"), { recursive: true });
    await writeFile(join(dir, "h8/impeccable-2/screenshots/1-impeccable.html-375.png"), "x");
    assert.equal(spawnSync(process.execPath, [script, "ranking", dir, "--root", root, "--min-rendered", "1"], { encoding: "utf8" }).status, 0);
  } finally {
    await removeTree(root);
  }
});

test("makeRanking leaves out a case where an arm has no graded run", async () => {
  const { makeRanking } = await import("../scripts/eval-design-judge.mjs");
  const files = { "evals/h0/case.json": JSON.stringify({ kind: "design", split: "holdout", visual: true, skills: ["dk-a"], prompt: "Task.", grade: { type: "design" } }) };
  files["dist/evals/x/h0/all-1/screenshots/1-all.html-375.png"] = "a";
  // The impeccable arm only failed to run: that is no result to rank.
  const cases = { h0: { split: "holdout", kind: "design", arms: { all: { runs: [{ run: 1, status: "pass" }] }, impeccable: { runs: [{ run: 1, status: "error" }, { run: 2, status: "pass", leak: true }] } } } };
  files["dist/evals/x/experiment.json"] = JSON.stringify({ arms: ["all", "impeccable"], cases });
  const root = await makeTree(files);
  try {
    // minRendered 1, so only the rule for an arm with no graded run leaves the case out.
    const r = await makeRanking(root, join(root, "dist/evals/x"), { seed: 1, minRendered: 1 });
    assert.deepEqual(r.cases, []);
  } finally {
    await removeTree(root);
  }
});

test("judgePackets reads the rubric items only under the rubric heading", async () => {
  const { makeTree: mt } = await import("./helpers.mjs");
  const dir = await mt({ "p/aaaaaaaa/task.md": "# Task\n\n- fit: not an item here\n\n## Rubric items\n\n- hierarchy: h\n", "p/aaaaaaaa/answer.md": "a", "p/aaaaaaaa/diff.txt": "" });
  try {
    let prompt;
    await judgePackets(join(dir, "p"), { name: "j", runner: async (o) => ((prompt = o.prompt), { ok: false }) });
    assert.match(prompt, /"hierarchy"/);
    assert.doesNotMatch(prompt, /"fit"/);
  } finally {
    await removeTree(dir);
  }
});

test("calibrate checks agreement for two providers and the A/A bar for one provider, also with identical scores", async () => {
  const j = (judge, c, s) => ({ judge, case: c, arm: "all", run: 1, scores: { hierarchy: s } });
  const same = [j("claude", "c1", 3), j("claude-2", "c1", 3), j("claude", "c2", 3), j("claude-2", "c2", 3)];
  let r = calibrate(same, "claude", "claude-2");
  assert.deepEqual([r.aa, r.spearman, r.meanAbsDiff, r.pass], [true, null, 0, true]);
  r = calibrate([j("claude", "c1", 5), j("claude-2", "c1", 3), j("claude", "c2", 3), j("claude-2", "c2", 1)], "claude", "claude-2");
  assert.deepEqual([r.aa, r.spearman, r.pass], [true, 1, false]);
  r = calibrate([j("claude", "c1", 5), j("codex", "c1", 3), j("claude", "c2", 3), j("codex", "c2", 1)], "claude", "codex");
  assert.deepEqual([r.aa, r.pass], [false, true]);
  const dir = await makeTree({ "j.json": JSON.stringify(same), "k.json": JSON.stringify([j("claude", "c1", 5), j("claude-2", "c1", 3), j("claude", "c2", 3), j("claude-2", "c2", 1)]) });
  try {
    assert.equal(spawnSync(process.execPath, [script, "calibrate", join(dir, "j.json"), "--a", "claude", "--b", "claude-2"], { encoding: "utf8" }).status, 0);
    assert.equal(spawnSync(process.execPath, [script, "calibrate", join(dir, "k.json"), "--a", "claude", "--b", "claude-2"], { encoding: "utf8" }).status, 1);
  } finally {
    await removeTree(dir);
  }
});

test("the questions judge gets the project files and classifies each question as needed, discovery and answered", async () => {
  const prompts = [];
  const questions = [{ text: "Approve A?", needed: true, discovery: false, answered: false }];
  const judge = gradeJudge({ runner: async ({ prompt }) => (prompts.push(prompt), { ok: true, answer: okJson({ questions }) }) });
  const fixture = [{ path: "PRODUCT.md", text: "Users: adults who cannot sleep." }];
  assert.deepEqual(await judge({ kind: "questions", testCase: { prompt: "Design the home screen." }, answer: "Approve A?", discovery: "none", fixture }), { questions });
  assert.match(prompts[0], /PRODUCT\.md[\s\S]*adults who cannot sleep/);
  assert.match(prompts[0], /"discovery": (true|<)/);
  assert.match(prompts[0], /"answered"/);
  assert.match(prompts[0], /approve|choose/i);
  // A question with no boolean class is no classification.
  for (const q of [{ text: "x", needed: "yes" }, { text: "x", needed: true, discovery: "no" }, "x"]) {
    const j = gradeJudge({ runner: async () => ({ ok: true, answer: okJson({ questions: [q] }) }) });
    assert.equal(await j({ kind: "questions", testCase: {}, answer: "" }), null, JSON.stringify(q));
  }
});

test("gradeJudge needs discovery and answered as booleans in each question, and asks again once", async () => {
  const replies = [okJson({ questions: [{ text: "who?", needed: true, answered: false }] }), okJson({ questions: [{ text: "who?", needed: true, discovery: true, answered: false }] })];
  let calls = 0;
  const judge = gradeJudge({ runner: async () => ({ ok: true, answer: replies[calls++] }) });
  assert.deepEqual(await judge({ kind: "questions", testCase: {}, answer: "" }), { questions: [{ text: "who?", needed: true, discovery: true, answered: false }] });
  assert.equal(calls, 2);
  for (const q of [{ needed: true, discovery: true }, { needed: true, answered: true }, { needed: true, discovery: "no", answered: false }]) {
    const bad = gradeJudge({ runner: async () => ({ ok: true, answer: okJson({ questions: [q] }) }) });
    assert.equal(await bad({ kind: "questions", testCase: {}, answer: "" }), null, JSON.stringify(q));
  }
});
