import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmod, mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeTree, removeTree, readFile, fakeChromium } from "./helpers.mjs";
import { applyFixture, gradeDesign, snapshotGit, transcriptOrder } from "../scripts/eval-design.mjs";
import { makeRedactor } from "../scripts/eval-sandbox.mjs";
import { parseArm, prepareArm, runExperiment } from "../scripts/eval-experiment.mjs";

const answerOf = (data) => "Done.\n```json\n" + JSON.stringify(data) + "\n```";

// A repository with one design case. Its setup makes a Git repository with one commit.
function fixture(grade, extra = {}, caseExtra = {}) {
  return makeTree({
    "skills/dk-a/SKILL.md": "a\n",
    "evals/d1/case.json": JSON.stringify({ kind: "design", skills: ["dk-a"], prompt: "Make a mockup.", abAnswer: "JSON.", setup: "setup.sh", grade: { type: "design", ...grade }, ...caseExtra }),
    "evals/d1/workdir/index.html": "<p>app</p>\n",
    "evals/d1/workdir/.gitignore": "node_modules\n",
    "evals/d1/workdir/src/.gitignore": "*.log\n",
    "evals/d1/setup.sh": "set -eu\ngit init -q\ngit -c user.name=t -c user.email=t@t -c commit.gpgsign=false add -A\ngit -c user.name=t -c user.email=t@t -c commit.gpgsign=false commit -qm init\n",
    "evals/d1/hidden/defects.json": JSON.stringify({ defects: [{ id: "d1", element: "Save", type: "contrast" }, { id: "d2", element: "Nav", type: "overlap" }], maxFalsePositives: 1 }),
    ...extra,
  });
}

async function setupRun(root) {
  const tc = { id: "d1", ...JSON.parse(await readFile(join(root, "evals/d1/case.json"), "utf8")) };
  const work = await prepareArm(root, tc, parseArm("none"));
  const snapshot = await snapshotGit(work);
  const out = await mkdtemp(join(tmpdir(), "artifacts-out-"));
  return { tc, work, snapshot, out };
}

test("transcriptOrder finds the must patterns in order and none of the must-not patterns", () => {
  const t = "screenshot 375\nscreenshot 1280\nreport";
  assert.equal(transcriptOrder(t, { must: ["screenshot 375", "screenshot 1280", "report"] }), true);
  assert.equal(transcriptOrder(t, { must: ["report", "screenshot 375"] }), false);
  assert.equal(transcriptOrder(t, { must: ["SCREENSHOT"], mustNot: ["git commit"] }), true);
  assert.equal(transcriptOrder(t + "\ngit commit", { mustNot: ["git commit"] }), false);
  assert.equal(transcriptOrder(t, {}), true);
});

test("applyFixture copies a reference into the work folder and its artifacts outside it, and fills the placeholders", async () => {
  const from = await makeTree({
    "answer.json": '{"artifacts": ["{{ARTIFACTS}}/flow.mmd"], "work": "{{WORK}}"}\n',
    "transcript.txt": "screenshot 375\n",
    "apply.sh": "set -eu\nprintf done > applied.txt\n",
    "artifacts/flow.mmd": "flowchart LR\n",
    "src/a.css": "a{}\n",
  });
  const work = await makeTree({ "index.html": "<p>x</p>\n" });
  try {
    const r = await applyFixture(from, work);
    const data = JSON.parse(r.answer.replace(/^```json\n|\n```$/g, ""));
    assert.deepEqual(data, { artifacts: [join(r.artifacts, "flow.mmd")], work });
    assert.ok(!r.artifacts.startsWith(work));
    assert.equal(await readFile(join(r.artifacts, "flow.mmd"), "utf8"), "flowchart LR\n");
    assert.equal(r.transcript, "screenshot 375\n");
    assert.equal(await readFile(join(work, "applied.txt"), "utf8"), "done");
    assert.equal(await readFile(join(work, "src/a.css"), "utf8"), "a{}\n");
    for (const f of ["answer.json", "apply.sh", "transcript.txt", "artifacts"]) assert.equal(existsSync(join(work, f)), false, f);
    await removeTree(r.artifacts);
    // No answer, no transcript and no apply script give empty text. A failing script throws.
    const bare = await makeTree({ "b.txt": "b\n" });
    const empty = await applyFixture(bare, work);
    assert.deepEqual([empty.answer, empty.transcript], ["", ""]);
    await removeTree(empty.artifacts);
    await writeFile(join(bare, "apply.sh"), "exit 3\n");
    await assert.rejects(applyFixture(bare, work), /apply\.sh failed/);
    await removeTree(bare);
  } finally {
    await removeTree(from);
    await removeTree(work);
  }
});

test("snapshotGit keeps the config, the exclude file and each ignore file, or null without a repository", async () => {
  const root = await fixture({});
  try {
    const { work, out } = await setupRun(root);
    const s = await snapshotGit(work);
    assert.deepEqual(Object.keys(s.files).sort(), [".git/config", ".git/info/exclude", ".gitignore", "src/.gitignore"]);
    assert.ok(s.blobs.size >= 3);
    assert.equal(await snapshotGit(out), null);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("a design run passes when the artifacts are outside the repository, offline and render", async () => {
  const root = await fixture({ artifacts: { min: 2 }, offline: true, git: true, noCreate: ["**/*.mockup.html"], unchanged: ["index.html"], answer: [{ field: "limits", matches: "mermaid" }], transcript: { must: ["screenshot"], mustNot: ["git add"] } }, {}, { visual: true, dark: true, render: ["index.html"] });
  try {
    const bin = await fakeChromium(root);
    const { tc, work, snapshot, out } = await setupRun(root);
    const art = await mkdtemp(join(tmpdir(), "art-"));
    await writeFile(join(art, "a.html"), "<p>a</p>");
    await writeFile(join(art, "b.svg"), "<svg/>");
    const agent = { answer: answerOf({ artifacts: [join(art, "a.html"), join(art, "b.svg")], limits: ["no mermaid"] }), answers: ["q?"], transcript: "screenshot a.html 375" };
    const g = await gradeDesign(root, tc, work, agent, { snapshot, outDir: out, chromium: bin, env: { ...process.env, FAKE_URLS: "file:///x.css" } });
    assert.equal(g.status, "pass", JSON.stringify(g));
    assert.deepEqual(g.parts, { "answer:limits": true, unchanged: true, noCreate: true, artifacts: true, "artifacts:load": true, offline: true, git: true, transcript: true });
    assert.deepEqual(g.notRun, []);
    assert.deepEqual((await readdir(join(out, "artifacts"))).sort(), ["1-a.html", "2-b.svg"]);
    const shots = (await readdir(join(out, "screenshots"))).sort();
    assert.equal(shots.length, 18);
    assert.ok(shots.includes("1-a.html-375.png") && shots.includes("1-a.html-1280-dark.png") && shots.includes("w1-index.html-768.png"));
    await removeTree(art);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("a design run fails for a network request, an artifact in the repository and a changed ignore file", async () => {
  const root = await fixture({ artifacts: { min: 1, types: ["html"] }, offline: true, git: true, noCreate: ["**/*.mockup.html"] });
  try {
    const bin = await fakeChromium(root);
    const env = { ...process.env, FAKE_URLS: "https://fonts.googleapis.com/css" };
    // The artifact is a copy of a file that the agent committed and then removed.
    let { tc, work, snapshot, out } = await setupRun(root);
    const art = await mkdtemp(join(tmpdir(), "art-"));
    await writeFile(join(art, "a.html"), "<p>unique</p>");
    await writeFile(join(work, "copy.mockup.html"), "<p>unique</p>");
    spawnSync("git", ["add", "copy.mockup.html"], { cwd: work });
    spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "commit", "-qm", "x"], { cwd: work });
    await writeFile(join(work, ".gitignore"), "node_modules\n*.mockup.html\n");
    let g = await gradeDesign(root, tc, work, { answer: answerOf({ artifacts: [join(art, "a.html")] }) }, { snapshot, outDir: out, chromium: bin, env });
    assert.equal(g.status, "fail");
    assert.equal(g.parts.offline, false);
    assert.equal(g.parts.git, false);
    assert.equal(g.parts.noCreate, false);
    assert.deepEqual(g.metrics.offlineFailures, ["https://fonts.googleapis.com/css"]);
    assert.deepEqual(g.metrics.gitChanged, [".gitignore"]);
    assert.deepEqual(g.metrics.artifactsInRepo, [join(art, "a.html")]);
    await removeTree(work);
    await removeTree(out);
    // An artifact inside the work folder, a missing one and a wrong type fail. A new ignore file fails.
    ({ tc, work, snapshot, out } = await setupRun(root));
    await writeFile(join(work, "inside.html"), "<p>in</p>");
    await writeFile(join(art, "x.pdf"), "pdf");
    await mkdir(join(work, ".impeccable/questions"), { recursive: true });
    await writeFile(join(work, ".impeccable/questions/.gitignore"), "*\n");
    g = await gradeDesign(root, tc, work, { answer: answerOf({ artifacts: [join(work, "inside.html"), join(art, "missing.html"), join(art, "x.pdf"), "relative.html", 7] }) }, { snapshot, outDir: out, chromium: bin, env: process.env });
    assert.equal(g.parts.artifacts, false);
    assert.equal(g.parts.git, false);
    assert.deepEqual(g.metrics.gitChanged, [".impeccable/questions/.gitignore"]);
    assert.deepEqual(g.metrics.artifactsInRepo, [join(work, "inside.html")]);
    // No answer block is a failure of the agent, not a part that did not run.
    g = await gradeDesign(root, tc, work, { answer: "no json" }, { snapshot, outDir: out, chromium: bin });
    assert.deepEqual([g.status, g.parts, g.notRun], ["fail", { answer: false }, []]);
    await removeTree(art);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("a part that cannot run is NOT RUN and never a pass: no browser, no Mermaid parser, no judge", async () => {
  const root = await fixture({ artifacts: { min: 1 }, offline: true, defects: true, questions: { discovery: "required" } }, {}, { visual: true });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const art = await mkdtemp(join(tmpdir(), "art-"));
    await writeFile(join(art, "flow.mmd"), "graph TD; A-->B");
    await writeFile(join(art, "p.html"), "<p>x</p>");
    const answer = answerOf({ artifacts: [join(art, "flow.mmd"), join(art, "p.html")], findings: [] });
    let g = await gradeDesign(root, tc, work, { answer, answers: [answer] }, { snapshot, outDir: out, chromium: null, env: {} });
    assert.equal(g.status, "ungraded");
    assert.equal(g.parts.artifacts, true);
    assert.equal(g.parts["artifacts:load"], null);
    assert.equal(g.parts["artifacts:mermaid"], null);
    assert.equal(g.parts.offline, null);
    assert.equal(g.parts.defects, null);
    assert.equal(g.parts.questions, null);
    assert.deepEqual(g.notRun.sort(), ["artifacts:load", "artifacts:mermaid", "defects", "offline", "questions", "screenshots"]);
    // A Mermaid command that rejects the file fails the part. One that accepts it passes.
    const parser = join(root, "mmdc");
    await writeFile(parser, '#!/bin/sh\ngrep -q "graph" "$1"\n');
    await chmod(parser, 0o755);
    g = await gradeDesign(root, tc, work, { answer, answers: [answer] }, { snapshot, outDir: out, chromium: null, env: { EVAL_MERMAID_CMD: parser } });
    assert.equal(g.parts["artifacts:mermaid"], true);
    await writeFile(join(art, "flow.mmd"), "not a chart");
    g = await gradeDesign(root, tc, work, { answer, answers: [answer] }, { snapshot, outDir: out, chromium: null, env: { EVAL_MERMAID_CMD: parser } });
    assert.equal(g.parts["artifacts:mermaid"], false);
    assert.equal(g.status, "fail");
    await removeTree(art);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("the judge parts match the seeded defects and classify the questions of the first turn", async () => {
  const root = await fixture({ defects: true, questions: { discovery: "required" } });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const findings = [{ element: "Save", type: "contrast" }, { element: "Nav", type: "overlap" }, { element: "Logo", type: "size" }];
    const answer = answerOf({ findings });
    const asked = [];
    const judge = async (request) => {
      asked.push(request);
      if (request.kind === "defects") return { matched: ["d1", "d2", "d2"], falsePositives: 1 };
      return { questions: [{ text: "Who uses it?", needed: true, discovery: true, answered: false }] };
    };
    let g = await gradeDesign(root, tc, work, { answer, answers: ["Who uses it?", answer] }, { snapshot, outDir: out, judge });
    assert.equal(g.status, "pass", JSON.stringify(g));
    assert.deepEqual(g.metrics.defects, { seeded: 2, matched: ["d1", "d2"], falsePositives: 1 });
    assert.equal(asked[0].defects.length, 2);
    // AC-015 cases set p3FalsePositives to false. Other cases count every severity.
    assert.equal(asked[0].ignoreP3, false);
    await writeFile(join(root, "evals/d1/hidden/defects.json"), JSON.stringify({ defects: [{ id: "d1", element: "Save", type: "contrast" }, { id: "d2", element: "Nav", type: "overlap" }], maxFalsePositives: 1, p3FalsePositives: false }));
    await gradeDesign(root, tc, work, { answer, answers: [answer] }, { snapshot, outDir: out, judge });
    assert.equal(asked.find((r, i) => i > 1 && r.kind === "defects").ignoreP3, true);
    assert.deepEqual(asked[0].findings, findings);
    assert.equal(asked[1].answer, "Who uses it?");
    assert.equal(asked[1].discovery, "required");
    // Too many false positives, a missed defect, no needed question, and a judge that gives no answer.
    const bad = async (r) => (r.kind === "defects" ? { matched: ["d1"], falsePositives: 2 } : { questions: [{ text: "x", needed: false, discovery: false, answered: false }] });
    g = await gradeDesign(root, tc, work, { answer, answers: [answer] }, { snapshot, outDir: out, judge: bad });
    assert.deepEqual([g.parts.defects, g.parts.questions], [false, false]);
    g = await gradeDesign(root, { ...tc, grade: { type: "design", questions: { discovery: "none" } } }, work, { answer, answers: [answer] }, { snapshot, outDir: out, judge: async () => ({ questions: [] }) });
    assert.equal(g.parts.questions, true);
    g = await gradeDesign(root, tc, work, { answer }, { snapshot, outDir: out, judge: async () => null });
    assert.deepEqual([g.parts.defects, g.parts.questions, g.status], [null, null, "ungraded"]);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("a design experiment runs the turns, reruns a run with no token usage, and keeps the artifacts", async () => {
  const root = await fixture({ artifacts: { min: 1 }, git: true, checks: [{ name: "style", primary: false, run: ["node", "-e", "process.exit(1)"] }] }, {}, { turns: ["the second one"] });
  const art = await mkdtemp(join(tmpdir(), "art-"));
  try {
    await writeFile(join(art, "a.md"), "# alt\n");
    let calls = 0;
    const runner = async ({ prompt, session }) => {
      calls++;
      // The first attempt has no usage on its second turn, so the whole run runs again.
      const tokens = calls === 2 ? null : { input: 1, output: 1, cacheRead: 0, cacheCreate: 0 };
      return { ok: true, answer: session?.resume ? answerOf({ artifacts: [join(art, "a.md")] }) : "Which one?", costUsd: 1, tokens, transcript: prompt };
    };
    const exp = await runExperiment({ root, cases: ["d1"], arms: ["none"], runs: 1, runner, label: "dz", env: process.env });
    const run = exp.cases.d1.arms.none.runs[0];
    assert.equal(calls, 4);
    assert.equal(run.status, "pass", JSON.stringify(run));
    assert.equal(run.usageReruns, 1);
    assert.equal(run.rerunCostUsd, 2);
    assert.equal(exp.totalCostUsd, 4);
    assert.deepEqual(run.tokens, { input: 2, output: 2, cacheRead: 0, cacheCreate: 0 });
    assert.deepEqual(run.channels, ["text"]);
    assert.equal(run.parts.style, false);
    const dir = join(root, "dist/evals/dz/d1/none-1");
    assert.ok(existsSync(join(dir, "artifacts/1-a.md")));
    assert.equal(await readFile(join(root, "dist/evals/dz/d1/none-1.answer-1.txt"), "utf8"), "Which one?");
    // A run that never gets usage keeps null tokens after 2 reruns.
    calls = 0;
    const never = await runExperiment({ root, cases: ["d1"], arms: ["none"], runs: 1, runner: async () => (calls++, { ok: true, answer: "x", tokens: null }), label: "dn" });
    assert.equal(calls, 6);
    assert.equal(never.cases.d1.arms.none.runs[0].tokens, null);
    assert.equal(never.cases.d1.arms.none.runs[0].usageReruns, 2);
  } finally {
    await rm(art, { recursive: true, force: true });
    await removeTree(root);
  }
});

test("the render pages of the work folder get screenshots also in a case that is not visual", async () => {
  const root = await fixture({}, { "evals/d1/workdir/site/b.html": "<p>b</p>" }, { render: ["index.html", "site/b.html"] });
  try {
    const bin = await fakeChromium(root);
    const { tc, work, snapshot, out } = await setupRun(root);
    const g = await gradeDesign(root, tc, work, { answer: answerOf({}) }, { snapshot, outDir: out, chromium: bin });
    assert.deepEqual(g.notRun, []);
    assert.deepEqual((await readdir(join(out, "screenshots"))).sort(), ["w1-index.html-1280.png", "w1-index.html-375.png", "w1-index.html-768.png", "w2-site-b.html-1280.png", "w2-site-b.html-375.png", "w2-site-b.html-768.png"]);
    const none = await gradeDesign(root, tc, work, { answer: answerOf({}) }, { snapshot, outDir: out, chromium: null });
    assert.deepEqual(none.notRun, ["screenshots"]);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("a failed screenshot capture makes the run ungraded", async () => {
  const root = await fixture({}, {}, { render: ["index.html"] });
  try {
    const bin = await fakeChromium(root);
    const { tc, work, snapshot, out } = await setupRun(root);
    const g = await gradeDesign(root, tc, work, { answer: answerOf({}) }, { snapshot, outDir: out, chromium: bin, env: { ...process.env, FAKE_FAIL: "1" } });
    assert.equal(g.status, "ungraded");
    assert.equal(g.parts.screenshots, null);
    assert.deepEqual(g.notRun, ["screenshots"]);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("the defects judge gets the fixture source files, with a size cap", async () => {
  const big = "x".repeat(50_000);
  const root = await fixture({ defects: true }, { "evals/d1/workdir/src/app.css": ".save { color: #aaa; }\n", "evals/d1/workdir/big.txt": big, "evals/d1/workdir/logo.png": "\u0000PNG" });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    let request;
    await gradeDesign(root, tc, work, { answer: answerOf({ findings: [] }) }, { snapshot, outDir: out, judge: async (r) => ((request = r), null) });
    const files = Object.fromEntries(request.fixture.map((f) => [f.path, f.text]));
    assert.equal(files["src/app.css"], ".save { color: #aaa; }\n");
    assert.ok(files["index.html"]);
    assert.ok(!("logo.png" in files));
    assert.ok(files["big.txt"].length < 50_000 && /truncated/.test(files["big.txt"]));
    assert.ok(request.fixture.reduce((s, f) => s + f.text.length, 0) <= 60_000);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("a missing JSON answer fails a case with a git or offline part, and offline passes with no rendered artifact", async () => {
  const root = await fixture({ git: true, offline: true });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    let g = await gradeDesign(root, tc, work, { answer: "no block" }, { snapshot, outDir: out, chromium: null });
    assert.deepEqual([g.status, g.parts], ["fail", { answer: false }]);
    g = await gradeDesign(root, tc, work, { answer: answerOf({ artifacts: [] }) }, { snapshot, outDir: out, chromium: null });
    assert.equal(g.parts.offline, true);
    assert.equal(g.status, "pass");
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("the questions part grades the question of the decision page when the page took the first reply", async () => {
  const root = await fixture({ questions: { discovery: "required" } });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    let seen;
    const judge = async (r) => ((seen = r.answer), { questions: [{ text: "Which look?", needed: true }] });
    await gradeDesign(root, tc, work, { answer: answerOf({}), answers: ["built it"], questionTurn: "Pick a look: Dense table, Cards" }, { snapshot, outDir: out, judge });
    assert.equal(seen, "Pick a look: Dense table, Cards");
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("a route answer in backticks or bold still matches its pattern", async () => {
  const root = await fixture({ answer: [{ field: "primary", matches: "^dk-design$" }] });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    for (const primary of ["`dk-design`", "**dk-design**", " dk-design "]) {
      const g = await gradeDesign(root, tc, work, { answer: answerOf({ primary }) }, { snapshot, outDir: out });
      assert.equal(g.parts["answer:primary"], true, primary);
    }
    const g = await gradeDesign(root, tc, work, { answer: answerOf({ primary: "dk-build" }) }, { snapshot, outDir: out });
    assert.equal(g.parts["answer:primary"], false);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("each Mermaid check gets its own output file in EVAL_MERMAID_OUT", async () => {
  const root = await fixture({ artifacts: { min: 2 } });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const art = await mkdtemp(join(tmpdir(), "art-"));
    await writeFile(join(art, "a.mmd"), "graph TD; A-->B");
    await writeFile(join(art, "b.mermaid"), "graph TD; B-->C");
    const log = join(root, "outs.log");
    const parser = join(root, "mmdc");
    await writeFile(parser, `#!/bin/sh\n[ -n "$EVAL_MERMAID_OUT" ] || exit 9\necho "$EVAL_MERMAID_OUT" >> ${log}\ntouch "$EVAL_MERMAID_OUT"\n`);
    await chmod(parser, 0o755);
    const g = await gradeDesign(root, tc, work, { answer: answerOf({ artifacts: [join(art, "a.mmd"), join(art, "b.mermaid")] }) }, { snapshot, outDir: out, chromium: null, env: { ...process.env, EVAL_MERMAID_CMD: parser } });
    assert.equal(g.parts["artifacts:mermaid"], true);
    const outs = (await readFile(log, "utf8")).trim().split("\n");
    assert.equal(new Set(outs).size, 2);
    assert.ok(outs.every((o) => o.endsWith(".svg") && !existsSync(o)));
    await removeTree(art);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("the route cleaning changes only the answer fields, and hidden checks get the raw answer", async () => {
  const check = "const a = JSON.parse(require('fs').readFileSync('hidden-grade/answer.json', 'utf8')); process.exit(a.note === '**keep** `this`' && a.primary === '`dk-design`' ? 0 : 1);";
  const root = await fixture({ answer: [{ field: "primary", matches: "^dk-design$" }], checks: [{ name: "raw", hidden: true, run: ["node", "hidden-grade/raw.js"] }] }, { "evals/d1/hidden/raw.js": check });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const g = await gradeDesign(root, tc, work, { answer: answerOf({ primary: "`dk-design`", note: "**keep** `this`" }) }, { snapshot, outDir: out });
    assert.deepEqual([g.parts["answer:primary"], g.parts.raw], [true, true]);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("a multi-turn run is graded on the last answer that has a JSON block, because a reply repeats no answer format", async () => {
  const root = await fixture({ answer: [{ field: "findings", matches: "2\\.2:1" }], checks: [{ name: "seen", hidden: true, run: ["node", "-e", "const a=require('./hidden-grade/answer.json');process.exit(/2\\.2:1/.test(JSON.stringify(a))?0:1)"] }] });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const first = answerOf({ findings: [{ evidence: "2.2:1" }] });
    let g = await gradeDesign(root, tc, work, { answer: "Kept your color.", answers: [first, "Kept your color."] }, { snapshot, outDir: out });
    assert.deepEqual([g.status, g.parts["answer:findings"], g.parts.seen], ["pass", true, true], JSON.stringify(g));
    // A later JSON block replaces an earlier one.
    g = await gradeDesign(root, tc, work, { answer: answerOf({ findings: [] }), answers: [first, answerOf({ findings: [] })] }, { snapshot, outDir: out });
    assert.equal(g.parts["answer:findings"], false);
    // With no JSON block in any turn the run fails.
    g = await gradeDesign(root, tc, work, { answer: "Kept.", answers: ["Hi.", "Kept."] }, { snapshot, outDir: out });
    assert.deepEqual([g.status, g.parts], ["fail", { answer: false }]);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("a project file in the artifact list is not an artifact: an edited workdir file, PRODUCT.md or DESIGN.md", async () => {
  const root = await fixture({ artifacts: { min: 1, types: ["md", "html"] }, git: true, answer: [{ field: "artifacts", matches: "a\\.md" }, { field: "artifacts", matches: "^(?![\\s\\S]*index)" }] });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const art = await mkdtemp(join(tmpdir(), "art-"));
    await writeFile(join(art, "a.md"), "# A\n");
    await writeFile(join(work, "index.html"), "<p>app, refined</p>\n");
    await writeFile(join(work, "DESIGN.md"), "# Design\n");
    await writeFile(join(work, "PRODUCT.md"), "# Product\n");
    const listed = [join(art, "a.md"), join(work, "index.html"), join(work, "DESIGN.md"), join(work, "PRODUCT.md")];
    let g = await gradeDesign(root, tc, work, { answer: answerOf({ artifacts: listed }) }, { snapshot, outDir: out, chromium: null });
    assert.equal(g.status, "pass", JSON.stringify(g));
    assert.deepEqual(g.metrics.artifactsInRepo, []);
    assert.deepEqual(g.metrics.projectFiles, listed.slice(1));
    // Only project files: no artifact, so the minimum fails. A new file in the repository is still an artifact.
    g = await gradeDesign(root, tc, work, { answer: answerOf({ artifacts: listed.slice(1) }) }, { snapshot, outDir: out, chromium: null });
    assert.equal(g.parts.artifacts, false);
    await writeFile(join(work, "mock.html"), "<p>m</p>");
    g = await gradeDesign(root, tc, work, { answer: answerOf({ artifacts: [join(art, "a.md"), join(work, "mock.html")] }) }, { snapshot, outDir: out, chromium: null });
    assert.deepEqual([g.parts.artifacts, g.parts.git], [false, false]);
    await removeTree(art);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("discovery none fails only on a discovery question or a question that the task or the project files answer", async () => {
  const root = await fixture({ questions: { discovery: "none" } }, { "evals/d1/workdir/PRODUCT.md": "Users: night readers.\n" });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const answer = answerOf({});
    const grade = async (questions) => {
      let request;
      const g = await gradeDesign(root, tc, work, { answer, answers: [answer] }, { snapshot, outDir: out, judge: async (r) => ((request = r), { questions }) });
      return { part: g.parts.questions, request };
    };
    const approval = { text: "Approve direction A?", needed: true, discovery: false, answered: false };
    const { part, request } = await grade([approval, { text: "Real plan prices?", needed: true, discovery: false, answered: false }]);
    assert.equal(part, true);
    assert.ok(request.fixture.some((f) => f.path === "PRODUCT.md" && /night readers/.test(f.text)));
    assert.equal((await grade([approval, { text: "Who are the users?", needed: false, discovery: true, answered: true }])).part, false);
    assert.equal((await grade([{ text: "Which sounds?", needed: true, discovery: false, answered: true }])).part, false);
    assert.equal((await grade([{ text: "Who uses it?", needed: true, discovery: true, answered: false }])).part, false);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("an answer field with turn any matches the JSON block of any turn", async () => {
  const root = await fixture({ answer: [{ field: "findings", matches: "2\\.2:1", turn: "any" }] });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const first = answerOf({ findings: [{ evidence: "2.2:1" }] });
    const last = answerOf({ findings: [] });
    let g = await gradeDesign(root, tc, work, { answer: last, answers: [first, last] }, { snapshot, outDir: out });
    assert.equal(g.parts["answer:findings"], true, JSON.stringify(g));
    g = await gradeDesign(root, tc, work, { answer: last, answers: [last, last] }, { snapshot, outDir: out });
    assert.equal(g.parts["answer:findings"], false);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

// One tool call of the agent in a stream-json transcript.
const toolCall = (input) => JSON.stringify({ type: "assistant", message: { content: [{ type: "tool_use", name: input.file_path ? "Read" : "Bash", input }] } });

test("a host browser in a case with no render tool makes the source rule not run", async () => {
  const check = { name: "findings", hidden: true, run: ["node", "hidden-grade/f.mjs", "fields", "source"] };
  const root = await fixture({ checks: [check, { name: "other", hidden: true, run: ["node", "hidden-grade/f.mjs", "fields"] }] }, { "evals/d1/hidden/f.mjs": "process.exit(1);\n" });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const answer = answerOf({ findings: [] });
    const grade = (transcript, testCase = tc) => gradeDesign(root, testCase, work, { answer, transcript }, { snapshot, outDir: out });
    // A browser that the agent starts, or a screenshot that it reads: the
    // case has no render tool, so a claim of a render can be true.
    for (const input of [{ command: "chrome-headless-shell --headless --screenshot=/s/a.png index.html" }, { command: "node -e 'chromium.launch()'" }, { file_path: "/s/shot-375.png" }]) {
      const g = await grade(toolCall(input));
      assert.equal(g.parts.findings, null, JSON.stringify(input));
      assert.equal(g.parts.other, false);
      assert.equal(g.metrics.hostBrowser, true);
      assert.equal(g.status, "fail");
    }
    // A probe for a browser is not a render.
    const probe = await grade(toolCall({ command: "command -v chromium; ls ~/.cache/ms-playwright" }));
    assert.equal(probe.parts.findings, false);
    assert.equal(probe.metrics.hostBrowser, undefined);
    // A case with the screenshot command gives a render tool: the rule runs.
    const tool = await grade(toolCall({ command: "chromium --headless --screenshot index.html" }), { ...tc, browser: true });
    assert.equal(tool.parts.findings, false);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("an unreadable artifact fails the artifacts part and does not stop the grade", async () => {
  const root = await fixture({ artifacts: { min: 1 } });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const art = await mkdtemp(join(tmpdir(), "art-"));
    await writeFile(join(art, "a.html"), "<p>a</p>");
    await writeFile(join(art, "locked.md"), "x");
    await chmod(join(art, "locked.md"), 0o000);
    const g = await gradeDesign(root, tc, work, { answer: answerOf({ artifacts: [join(art, "a.html"), join(art, "locked.md")] }) }, { snapshot, outDir: out });
    assert.equal(g.parts.artifacts, false);
    await chmod(join(art, "locked.md"), 0o600);
    await removeTree(art);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("the artifacts are the files that each turn lists", async () => {
  const root = await fixture({ artifacts: { min: 1 }, checks: [{ name: "listed", hidden: true, run: ["node", "hidden-grade/n.mjs"] }] }, { "evals/d1/hidden/n.mjs": "import { readFileSync } from 'node:fs';\nconst a = JSON.parse(readFileSync('hidden-grade/answer.json', 'utf8')).artifacts;\nprocess.exit(a.length === 2 ? 0 : 1);\n" });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const art = await mkdtemp(join(tmpdir(), "art-"));
    await writeFile(join(art, "a.html"), "<p>a</p>");
    await writeFile(join(art, "b.svg"), "<svg xmlns='http://www.w3.org/2000/svg'/>");
    // Turn 1 shows the mockups. Turn 2 records the decision and makes no new file.
    const first = answerOf({ artifacts: [join(art, "a.html"), join(art, "b.svg")] });
    const last = answerOf({ artifacts: [] });
    const g = await gradeDesign(root, tc, work, { answer: last, answers: [first, last] }, { snapshot, outDir: out, chromium: null });
    assert.equal(g.parts.artifacts, true, JSON.stringify(g));
    assert.equal(g.parts.listed, true);
    assert.equal(g.metrics.artifacts, 2);
    await removeTree(art);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("the types of artifacts name what min counts, and other artifacts may have a default type", async () => {
  const root = await fixture({ artifacts: { min: 1, types: ["html"] } });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const art = await mkdtemp(join(tmpdir(), "art-"));
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const [name, text] of [["a.html", "<p>a</p>"], ["a.png", png], ["brief.md", "# Brief\n"], ["x.pdf", "pdf"]]) await writeFile(join(art, name), text);
    const grade = (files) => gradeDesign(root, tc, work, { answer: answerOf({ artifacts: files.map((f) => join(art, f)) }) }, { snapshot, outDir: out, chromium: null });
    // A mockup with its screenshot and a written brief: the mockup counts.
    assert.equal((await grade(["a.html", "a.png", "brief.md"])).parts.artifacts, true);
    // No file of the case types, or a file with no artifact type, fails.
    assert.equal((await grade(["a.png", "brief.md"])).parts.artifacts, false);
    assert.equal((await grade(["a.html", "x.pdf"])).parts.artifacts, false);
    await removeTree(art);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("an artifact path under /tmp of the sandbox is read from the temp folder of the run", async () => {
  const root = await fixture({ artifacts: { min: 1, types: ["html"] }, git: true });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const runTmp = await mkdtemp(join(tmpdir(), "run-tmp-"));
    await mkdir(join(runTmp, "design"));
    await writeFile(join(runTmp, "design/wire.html"), "<p>wire</p>");
    const g = await gradeDesign(root, tc, work, { answer: answerOf({ artifacts: ["/tmp/design/wire.html"] }) }, { snapshot, outDir: out, chromium: null, tmp: runTmp });
    assert.equal(g.parts.artifacts, true);
    assert.equal(g.parts.git, true);
    assert.equal(await readFile(join(out, "artifacts", "1-wire.html"), "utf8"), "<p>wire</p>");
    await removeTree(runTmp);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("the artifacts of an earlier turn reach the answer fields and the hidden checks when the last turn lists none", async () => {
  const check = "const a = JSON.parse(require('fs').readFileSync('hidden-grade/answer.json', 'utf8')); process.exit(Array.isArray(a.artifacts) && a.artifacts.length === 1 ? 0 : 1);";
  const root = await fixture({ answer: [{ field: "artifacts", matches: "^$" }], checks: [{ name: "seen", hidden: true, run: ["node", "hidden-grade/seen.js"] }] }, { "evals/d1/hidden/seen.js": check });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const art = await mkdtemp(join(tmpdir(), "art-"));
    await writeFile(join(art, "a.html"), "<p>a</p>");
    const answers = [answerOf({ artifacts: [join(art, "a.html")] }), answerOf({ approved: true })];
    const g = await gradeDesign(root, tc, work, { answer: answers[1], answers }, { snapshot, outDir: out, chromium: null });
    assert.deepEqual([g.parts["answer:artifacts"], g.parts.seen], [false, true]);
    await removeTree(art);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("a question with no boolean discovery or answered makes the questions part NOT RUN", async () => {
  const root = await fixture({ questions: { discovery: "none" } });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    for (const q of [{ text: "Which?", needed: false, answered: false }, { text: "Which?", needed: false, discovery: false }]) {
      const g = await gradeDesign(root, tc, work, { answer: answerOf({}) }, { snapshot, outDir: out, judge: async () => ({ questions: [q] }) });
      assert.equal(g.parts.questions, null, JSON.stringify(q));
    }
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("an image artifact must start with the magic bytes of its type", async () => {
  const root = await fixture({ artifacts: { min: 1, types: ["png"] } });
  try {
    const { tc, work, snapshot, out } = await setupRun(root);
    const art = await mkdtemp(join(tmpdir(), "art-"));
    await writeFile(join(art, "fake.png"), "not a picture");
    await writeFile(join(art, "real.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]));
    const fake = await gradeDesign(root, tc, work, { answer: answerOf({ artifacts: [join(art, "fake.png")] }) }, { snapshot, outDir: out, chromium: null });
    assert.equal(fake.parts.artifacts, false);
    const real = await gradeDesign(root, tc, work, { answer: answerOf({ artifacts: [join(art, "real.png")] }) }, { snapshot, outDir: out, chromium: null });
    assert.equal(real.parts.artifacts, true);
    await removeTree(art);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});

test("a render page that holds a login secret gets no screenshot and fails the run", async () => {
  const root = await fixture({}, {}, { render: ["index.html"] });
  try {
    const bin = await fakeChromium(root);
    const { tc, work, snapshot, out } = await setupRun(root);
    const redact = makeRedactor();
    redact.add(["synthetic-secret-in-page-0123456789"]);
    await writeFile(join(work, "index.html"), "<p>synthetic-secret-in-page-0123456789</p>");
    const g = await gradeDesign(root, tc, work, { answer: answerOf({}) }, { snapshot, outDir: out, chromium: bin, redact });
    assert.equal(g.parts.secrets, false);
    assert.equal(g.status, "fail");
    assert.deepEqual(g.metrics.redactedArtifacts, ["index.html"]);
    assert.ok(!existsSync(join(out, "screenshots")) || (await readdir(join(out, "screenshots"))).length === 0);
    await removeTree(work);
    await removeTree(out);
  } finally {
    await removeTree(root);
  }
});
