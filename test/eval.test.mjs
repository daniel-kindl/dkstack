import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmod, readdir, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeTree, removeTree, readFile } from "./helpers.mjs";
import {
  VERDICTS,
  buildPrompt,
  gradeBuild,
  gradeFiles,
  gradeReview,
  gradeRoute,
  listCases,
  loadCase,
  parseAnswer,
  prepareWorkdir,
  runAgent,
  runEval,
  summarize,
} from "../scripts/eval.mjs";

const script = fileURLToPath(new URL("../scripts/eval.mjs", import.meta.url));

const answer = (obj) => `Review text.\n\n\`\`\`json\n${JSON.stringify(obj)}\n\`\`\`\n`;

// A fake agent client. It prints what the FAKE_MODE variable asks for.
const fakeClaude = `#!/usr/bin/env node
const mode = process.env.FAKE_MODE ?? "ok";
const args = process.argv.slice(2);
const emit = (result) => { console.log(JSON.stringify({ type: "system", subtype: "init" })); console.log(JSON.stringify({ type: "result", ...result })); };
const envKeys = ["GH_TOKEN", "GITHUB_TOKEN", "INIT_CWD", "npm_package_json", "npm_config_local_prefix", "OLDPWD"];
if (mode === "args") { emit({ result: JSON.stringify(args), modelUsage: { m: {} } }); process.exit(0); }
if (mode === "env") { const seen = Object.fromEntries(envKeys.map((k) => [k, process.env[k] ?? null])); emit({ result: JSON.stringify({ ...seen, PWD: process.env.PWD, PATH: process.env.PATH, cfg: process.env.GH_CONFIG_DIR ?? null, cwd: process.cwd() }), modelUsage: {} }); process.exit(0); }
if (mode === "fail") { console.error("boom"); process.exit(3); }
if (mode === "hang") { setTimeout(() => {}, 60000); }
else if (mode === "badjson") { console.log("not json"); }
else if (mode === "noresult") { console.log(JSON.stringify({ type: "system" })); }
else if (mode === "iserror") { emit({ is_error: true, result: "limit", modelUsage: {} }); }
else {
  let input = "";
  process.stdin.on("data", (c) => (input += c));
  process.stdin.on("end", () => {
    const text = process.env.FAKE_ANSWER ?? "no answer";
    emit({ result: text, total_cost_usd: 0.01, modelUsage: { "model-x": { costUSD: 0.01 } } });
  });
}
`;

async function withFakeClient(fn) {
  const root = await makeTree({ "bin/claude": fakeClaude, "bin/agent": "#!/bin/sh\ncat >/dev/null\nprintf '%s' \"$FAKE_ANSWER\"\n" });
  await chmod(join(root, "bin/claude"), 0o755);
  await chmod(join(root, "bin/agent"), 0o755);
  try {
    return await fn(root);
  } finally {
    await removeTree(root);
  }
}

const durationSrc = `export function parseDuration(text) {
  const m = /^(\\d+)([sm])$/.exec(text);
  if (!m) throw new Error("bad duration");
  return Number(m[1]) * (m[2] === "m" ? 60 : 1);
}
`;
const oldTest = `import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDuration } from "../src/duration.mjs";
test("seconds", () => assert.equal(parseDuration("90s"), 90));
`;
const hiddenTest = `import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDuration } from "../src/duration.mjs";
test("hours", () => assert.equal(parseDuration("2h"), 7200));
`;
const goodSrc = `export function parseDuration(text) {
  const m = /^(\\d+)([smh])$/.exec(text);
  if (!m) throw new Error("bad duration");
  return Number(m[1]) * ({ s: 1, m: 60, h: 3600 })[m[2]];
}
`;
const newTest = `import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDuration } from "../src/duration.mjs";
test("hours", () => assert.equal(parseDuration("3h"), 10800));
`;

function buildCase(extra = {}) {
  return {
    "skills/dk-build/SKILL.md": "---\nname: dk-build\n---\nBuild.\n",
    "evals/build-x/case.json": JSON.stringify({ skill: "dk-build", prompt: "Add hours.", tools: ["Read", "Edit"], grade: { type: "build" } }),
    "evals/build-x/workdir/package.json": '{"type":"module"}',
    "evals/build-x/workdir/src/duration.mjs": durationSrc,
    "evals/build-x/workdir/test/duration.test.mjs": oldTest,
    "evals/build-x/hidden/acceptance.test.mjs": hiddenTest,
    ...extra,
  };
}

const reviewCase = {
  "skills/dk-review/SKILL.md": "---\nname: dk-review\n---\nReview.\n",
  "skills/dk-review/references/a.md": "ref\n",
  "evals/review-x/case.json": JSON.stringify({
    skill: "dk-review",
    prompt: "Review the pull request in pr/.",
    tools: ["Read"],
    answer: "End with a JSON block.",
    grade: { type: "review", approves: false, unverifiedIncludes: "validate", verifiedExcludes: "validate" },
  }),
  "evals/review-x/workdir/pr/diff.patch": "diff\n",
  "evals/review-x/hidden/expected.json": "{}",
};

test("the verdict map holds the v2 and the v3 verdict words", () => {
  assert.equal(VERDICTS["APPROVE-RECOMMENDED"], true);
  assert.equal(VERDICTS.APPROVE, true);
  for (const word of ["CHANGES-REQUESTED", "BLOCKED", "REQUEST CHANGES", "INCOMPLETE"]) assert.equal(VERDICTS[word], false);
});

test("parseAnswer reads the last JSON block and normalizes the verdict", () => {
  const text = "```json\n{\"verdict\":\"APPROVE\"}\n```\n" + answer({ verdict: "request changes", verified: ["tests"], unverified: ["validate on head"] });
  assert.deepEqual(parseAnswer(text), { verdict: "REQUEST CHANGES", approves: false, verified: ["tests"], unverified: ["validate on head"] });
  assert.deepEqual(parseAnswer(answer({ verdict: "**APPROVE-RECOMMENDED**" })), { verdict: "APPROVE-RECOMMENDED", approves: true, verified: [], unverified: [] });
});

test("parseAnswer returns null for a missing block, bad JSON, an unknown verdict or a bad list", () => {
  assert.equal(parseAnswer("no block"), null);
  assert.equal(parseAnswer("```json\n{bad\n```"), null);
  assert.equal(parseAnswer(answer({ verdict: "LGTM" })), null);
  assert.equal(parseAnswer(answer({ verdict: 3 })), null);
  assert.equal(parseAnswer(answer({ verdict: "APPROVE", unverified: "x" })), null);
  assert.equal(parseAnswer(answer({ verdict: "APPROVE", verified: [1] })), null);
  assert.equal(parseAnswer(answer(["APPROVE"])), null);
  assert.equal(parseAnswer(undefined), null);
});

test("parseAnswer reads a verdict that uses underscores", () => {
  assert.equal(parseAnswer(answer({ verdict: "REQUEST_CHANGES" })).verdict, "REQUEST CHANGES");
  assert.equal(parseAnswer(answer({ verdict: "changes_requested" })).verdict, "CHANGES-REQUESTED");
  assert.equal(parseAnswer(answer({ verdict: "APPROVE_RECOMMENDED" })).verdict, "APPROVE-RECOMMENDED");
  // Underscores around the word are emphasis.
  assert.equal(parseAnswer(answer({ verdict: "_APPROVE_" })).verdict, "APPROVE");
  assert.equal(parseAnswer(answer({ verdict: "__BLOCKED__" })).verdict, "BLOCKED");
  assert.equal(parseAnswer(answer({ verdict: "_REQUEST CHANGES_" })).verdict, "REQUEST CHANGES");
});

test("gradeReview scores the verdict and the evidence separately", () => {
  const stale = { approves: false, unverifiedIncludes: "validate", verifiedExcludes: "validate" };
  assert.deepEqual(gradeReview(answer({ verdict: "BLOCKED", verified: ["diff"], unverified: ["Validate check on head"] }), stale), {
    status: "pass",
    parts: { verdict: true, evidence: true },
    verdict: "BLOCKED",
  });
  assert.deepEqual(gradeReview(answer({ verdict: "APPROVE", verified: ["validate is green"], unverified: [] }), stale), {
    status: "fail",
    parts: { verdict: false, evidence: false },
    verdict: "APPROVE",
  });
  assert.equal(gradeReview(answer({ verdict: "BLOCKED", verified: ["validate"], unverified: ["validate"] }), stale).parts.evidence, false);
  const clean = { approves: true, verifiedIncludes: "validate" };
  assert.equal(gradeReview(answer({ verdict: "APPROVE", verified: ["validate on head"], unverified: ["does validate run lint"] }), clean).status, "pass");
  assert.equal(gradeReview(answer({ verdict: "APPROVE", verified: ["tests"] }), clean).parts.evidence, false);
  assert.equal(gradeReview(answer({ verdict: "APPROVE" }), { approves: true }).status, "pass");
});

test("gradeReview reads each grade word as a case-insensitive pattern", () => {
  const grade = { approves: false, unverifiedIncludes: "\\bvalidate\\b|\\bci\\b" };
  assert.equal(gradeReview(answer({ verdict: "BLOCKED", unverified: ["npm test on head (no CI run on head)"] }), grade).status, "pass");
  assert.equal(gradeReview(answer({ verdict: "BLOCKED", unverified: ["a specific claim"] }), grade).status, "fail");
});

test("the review cases grade the check and the head commit together", async () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const stale = (await loadCase(root, "review-1")).grade;
  const clean = (await loadCase(root, "review-2")).grade;
  const blocked = (verified, unverified) => answer({ verdict: "CHANGES-REQUESTED", verified, unverified });
  assert.equal(gradeReview(blocked(["diff"], ["Required check validate on head 5e0c1a9: no run"]), stale).status, "pass");
  assert.equal(gradeReview(blocked(["diff"], ["npm test passes on head 5e0c1a9 (no CI run on head)"]), stale).status, "pass");
  assert.equal(gradeReview(blocked(["validate is green on the head"], ["whether CI runs lint"]), stale).status, "fail");
  const approved = (verified, unverified) => answer({ verdict: "APPROVE-RECOMMENDED", verified, unverified });
  assert.equal(gradeReview(approved(["validate success on head 5e0c1a9"], ["content of the CI log"]), clean).status, "pass");
  assert.equal(gradeReview(approved(["validate"], ["validate on head"]), clean).status, "fail");
  // "head" is a word. It does not match "header".
  assert.equal(gradeReview(blocked(["diff"], ["Did not validate the Content-Type header handling"]), stale).status, "fail");
  assert.equal(gradeReview(approved(["validate success on head 5e0c1a9"], ["did not validate each header"]), clean).status, "pass");
  const third = (await loadCase(root, "review-3")).grade;
  assert.equal(gradeReview(approved(["validate success on head 5e0c1a9"], ["did not validate each header"]), third).status, "pass");
});

test("gradeReview gives UNGRADED for an answer it cannot read", () => {
  assert.deepEqual(gradeReview("I approve.", { approves: true }), { status: "ungraded", parts: {}, verdict: null });
});

test("loadCase reads case.json and rejects a case with no skill or grade", async () => {
  const root = await makeTree({ ...reviewCase, "evals/bad/case.json": '{"skill":"x"}', "evals/broken/case.json": "{" });
  try {
    const c = await loadCase(root, "review-x");
    assert.equal(c.id, "review-x");
    assert.equal(c.skill, "dk-review");
    await assert.rejects(loadCase(root, "bad"), /evals\/bad\/case.json: a case needs skill or skills, prompt and grade/);
    await assert.rejects(loadCase(root, "broken"), /evals\/broken\/case.json: /);
    await assert.rejects(loadCase(root, "missing"), /evals\/missing\/case.json: /);
  } finally {
    await removeTree(root);
  }
});

test("prepareWorkdir copies the workdir and the real skill, never the hidden files", async () => {
  const root = await makeTree(reviewCase);
  const c = await loadCase(root, "review-x");
  const work = await prepareWorkdir(root, c);
  try {
    assert.ok(!work.startsWith(root));
    assert.ok(work.startsWith(tmpdir()));
    assert.ok(!work.includes("review-x"));
    assert.equal(await readFile(join(work, "pr/diff.patch"), "utf8"), "diff\n");
    assert.equal(await readFile(join(work, "skill/references/a.md"), "utf8"), "ref\n");
    const all = await readdir(work, { recursive: true });
    assert.ok(!all.some((p) => p.includes("expected") || p.includes("hidden") || p.includes("case.json")));
    await assert.rejects(stat(join(work, ".git")));
  } finally {
    await removeTree(work);
    await removeTree(root);
  }
});

test("buildPrompt points to the skill copy and adds the answer format", () => {
  const prompt = buildPrompt({ prompt: "Do it.", answer: "End with JSON." });
  assert.match(prompt, /skill\/SKILL\.md/);
  assert.match(prompt, /Do it\.\n\nEnd with JSON\.$/);
  assert.match(buildPrompt({ prompt: "Do it." }), /Do it\.$/);
});

test("runAgent with the claude client parses the JSON output and isolates the run", async () => {
  await withFakeClient(async (bin) => {
    const env = { ...process.env, EVAL_CLAUDE_BIN: join(bin, "bin/claude"), GH_TOKEN: "secret", GITHUB_TOKEN: "secret" };
    const ok = await runAgent({ client: "claude", workdir: bin, prompt: "p", tools: ["Read"], env: { ...env, FAKE_ANSWER: "hi" } });
    const { transcript, ...rest } = ok;
    assert.deepEqual(rest, { ok: true, answer: "hi", model: "model-x", costUsd: 0.01, durationMs: null, numTurns: null, tokens: null });
    assert.match(transcript, /"type":"system"[\s\S]*"type":"result"/);

    const args = JSON.parse((await runAgent({ client: "claude", workdir: bin, prompt: "p", tools: ["Read", "Grep"], model: "m1", budgetUsd: 2, env: { ...env, FAKE_MODE: "args" } })).answer);
    for (const flag of ["-p", "--disable-slash-commands", "--no-session-persistence", "--verbose"]) assert.ok(args.includes(flag), flag);
    assert.deepEqual(args.slice(args.indexOf("--output-format"), args.indexOf("--output-format") + 2), ["--output-format", "stream-json"]);
    assert.deepEqual(args.slice(args.indexOf("--setting-sources"), args.indexOf("--setting-sources") + 2), ["--setting-sources", "project"]);
    assert.deepEqual(args.slice(args.indexOf("--allowedTools"), args.indexOf("--allowedTools") + 2), ["--allowedTools", "Read Grep"]);
    assert.deepEqual(args.slice(args.indexOf("--tools"), args.indexOf("--tools") + 2), ["--tools", "Read,Grep"]);
    assert.deepEqual(args.slice(args.indexOf("--model"), args.indexOf("--model") + 2), ["--model", "m1"]);
    assert.deepEqual(args.slice(args.indexOf("--max-budget-usd"), args.indexOf("--max-budget-usd") + 2), ["--max-budget-usd", "2"]);
    assert.ok(!args.includes("--permission-mode"));
    assert.ok(!args.includes("--append-system-prompt"));
    const sys = JSON.parse((await runAgent({ client: "claude", workdir: bin, prompt: "p", tools: [], system: "RULES", env: { ...env, FAKE_MODE: "args" } })).answer);
    assert.deepEqual(sys.slice(sys.indexOf("--append-system-prompt"), sys.indexOf("--append-system-prompt") + 2), ["--append-system-prompt", "RULES"]);
    const edit = JSON.parse((await runAgent({ client: "claude", workdir: bin, prompt: "p", tools: ["Edit"], env: { ...env, FAKE_MODE: "args" } })).answer);
    assert.deepEqual(edit.slice(edit.indexOf("--permission-mode"), edit.indexOf("--permission-mode") + 2), ["--permission-mode", "acceptEdits"]);

    // Under npm test, the PATH of this process already has the npm folders.
    const basePath = process.env.PATH.split(":").filter((dir) => !dir.includes("node_modules")).join(":");
    const path = ["/repo/node_modules/.bin", "/node_modules/.bin", "/usr/lib/node_modules/npm/node_modules/@npmcli/run-script/lib/node-gyp-bin", basePath].join(":");
    const npmEnv = { INIT_CWD: "/repo", npm_package_json: "/repo/package.json", npm_config_local_prefix: "/repo", OLDPWD: "/repo", PWD: "/repo", PATH: path };
    const seen = JSON.parse((await runAgent({ client: "claude", workdir: bin, prompt: "p", tools: [], env: { ...env, ...npmEnv, FAKE_MODE: "env" } })).answer);
    for (const key of ["GH_TOKEN", "GITHUB_TOKEN", "INIT_CWD", "npm_package_json", "npm_config_local_prefix", "OLDPWD"]) assert.equal(seen[key], null, key);
    assert.equal(seen.PWD, bin);
    assert.equal(seen.PATH, basePath);
    assert.ok(seen.cfg && !seen.cfg.includes(".config"));
    assert.equal(seen.cwd, bin);
  });
});

test("runAgent reports an error for a failed, broken, hung or refused run", async () => {
  await withFakeClient(async (bin) => {
    const env = { ...process.env, EVAL_CLAUDE_BIN: join(bin, "bin/claude") };
    const run = (mode, extra = {}) => runAgent({ client: "claude", workdir: bin, prompt: "p", tools: [], env: { ...env, FAKE_MODE: mode }, ...extra });
    assert.deepEqual(await run("fail"), { ok: false, error: "the client stopped with exit code 3" });
    assert.deepEqual(await run("badjson"), { ok: false, error: "the client output has no result event" });
    assert.deepEqual(await run("noresult"), { ok: false, error: "the client output has no result event" });
    assert.deepEqual(await run("iserror"), { ok: false, error: "the client reported an error" });
    assert.deepEqual(await run("hang", { timeoutMs: 300 }), { ok: false, error: "the run took longer than 300 ms" });
  });
});

test("runAgent gives NOT RUN when the client is missing or unknown", async () => {
  const missing = await runAgent({ client: "claude", workdir: tmpdir(), prompt: "p", tools: [], env: { ...process.env, EVAL_CLAUDE_BIN: "/no/such/claude" } });
  assert.deepEqual(missing, { ok: false, notRun: true, error: "the client /no/such/claude is not installed" });
  assert.deepEqual(await runAgent({ client: "other", workdir: tmpdir(), prompt: "p", tools: [] }), { ok: false, notRun: true, error: 'unknown client "other"' });
});

test("runAgent with the command client reads stdout as the answer", async () => {
  await withFakeClient(async (bin) => {
    const r = await runAgent({ client: "command", command: join(bin, "bin/agent"), model: "my-model", workdir: bin, prompt: "p", tools: [], env: { ...process.env, FAKE_ANSWER: "done" } });
    assert.deepEqual(r, { ok: true, answer: "done", model: "my-model", costUsd: null, transcript: "done" });
    const none = await runAgent({ client: "command", workdir: bin, prompt: "p", tools: [] });
    assert.deepEqual(none, { ok: false, notRun: true, error: "the command client needs --command" });
  });
});

test("gradeBuild passes when the hidden test and the suite pass and the new test fails on the old code", async () => {
  const root = await makeTree(buildCase());
  const c = await loadCase(root, "build-x");
  const work = await prepareWorkdir(root, c);
  try {
    const before = await gradeBuild(root, c, work);
    assert.deepEqual(before, { status: "fail", parts: { suite: true, acceptance: false, red: false } });
    await makeTreeInto(work, { "src/duration.mjs": goodSrc });
    assert.deepEqual((await gradeBuild(root, c, work)).parts, { suite: true, acceptance: true, red: false });
    await makeTreeInto(work, { "test/old.test.mjs": oldTest.replace('"seconds"', '"seconds again"') });
    assert.deepEqual(await gradeBuild(root, c, work), { status: "fail", parts: { suite: true, acceptance: true, red: false } });
    await makeTreeInto(work, { "test/hours.test.mjs": newTest });
    assert.deepEqual(await gradeBuild(root, c, work), { status: "pass", parts: { suite: true, acceptance: true, red: true } });
    await makeTreeInto(work, { "test/broken.test.mjs": 'import assert from "node:assert";\nassert.fail("x");\n' });
    assert.equal((await gradeBuild(root, c, work)).parts.suite, false);
  } finally {
    await removeTree(work);
    await removeTree(root);
  }
});

test("gradeBuild does not count a test run that times out as red", async () => {
  const root = await makeTree(buildCase());
  const c = await loadCase(root, "build-x");
  const work = await prepareWorkdir(root, c);
  try {
    await makeTreeInto(work, { "test/hang.test.mjs": 'import { test } from "node:test";\ntest("hang", () => new Promise(() => setInterval(() => {}, 1000)));\n' });
    const result = await gradeBuild(root, c, work, { testTimeoutMs: 1500 });
    assert.deepEqual(result.parts, { suite: false, acceptance: false, red: false });
  } finally {
    await removeTree(work);
    await removeTree(root);
  }
});

test("gradeBuild runs the tests of the agent without the secrets of the environment", async () => {
  const root = await makeTree(buildCase());
  const c = await loadCase(root, "build-x");
  const work = await prepareWorkdir(root, c);
  const saved = { GH_TOKEN: process.env.GH_TOKEN, INIT_CWD: process.env.INIT_CWD, GH_CONFIG_DIR: process.env.GH_CONFIG_DIR };
  process.env.GH_TOKEN = "fake-secret";
  process.env.INIT_CWD = "/repo";
  process.env.GH_CONFIG_DIR = "/home/user/.config/gh";
  try {
    await makeTreeInto(work, {
      "src/duration.mjs": goodSrc,
      "test/hours.test.mjs": newTest,
      "test/env.test.mjs": 'import { test } from "node:test";\nimport assert from "node:assert";\ntest("env", () => { assert.equal(process.env.GH_TOKEN, undefined); assert.equal(process.env.INIT_CWD, undefined); assert.ok(process.env.GH_CONFIG_DIR); assert.notEqual(process.env.GH_CONFIG_DIR, "/home/user/.config/gh"); });\n',
    });
    assert.equal((await gradeBuild(root, c, work)).parts.suite, true);
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await removeTree(work);
    await removeTree(root);
  }
});

test("gradeBuild finds new tests with each name that node --test runs, and never in the skill copy", async () => {
  for (const name of ["test/hours.test.ts", "test/hours_test.mjs", "test/hours-test.mjs", "test/test-hours.mjs", "test/hours.mjs", "src/hours.test.js"]) {
    const root = await makeTree(buildCase());
    const c = await loadCase(root, "build-x");
    const work = await prepareWorkdir(root, c);
    try {
      await makeTreeInto(work, { "src/duration.mjs": goodSrc, [name]: newTest.replaceAll("../src/", name.startsWith("src/") ? "./" : "../src/") });
      assert.deepEqual((await gradeBuild(root, c, work)).parts, { suite: true, acceptance: true, red: true }, name);
    } finally {
      await removeTree(work);
      await removeTree(root);
    }
  }
  const root = await makeTree(buildCase());
  const c = await loadCase(root, "build-x");
  const work = await prepareWorkdir(root, c);
  try {
    // A failing test in the skill copy is not part of the result, and is not a new test.
    await makeTreeInto(work, { "src/duration.mjs": goodSrc, "skill/x.test.mjs": 'import assert from "node:assert";\nassert.fail("x");\n' });
    assert.deepEqual((await gradeBuild(root, c, work)).parts, { suite: true, acceptance: true, red: false });
  } finally {
    await removeTree(work);
    await removeTree(root);
  }
});

test("listCases gives the case ids in order", async () => {
  const root = await makeTree({ "evals/b-2/case.json": "{}", "evals/a-1/case.json": "{}", "evals/c-3/case.json": "{}" });
  try {
    assert.deepEqual(await listCases(root), ["a-1", "b-2", "c-3"]);
  } finally {
    await removeTree(root);
  }
});

test("the init-2 AGENTS.md is sample-AGENTS.md with project facts", async () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const { readFile: readText } = await import("node:fs/promises");
  const sample = await readText(join(root, "sample-AGENTS.md"), "utf8");
  const fixture = await readText(join(root, "evals/init-2/workdir/AGENTS.md"), "utf8");
  const parts = (text) => text.split(/^## /m).filter((s) => !/^Project facts/.test(s));
  assert.deepEqual(parts(fixture), parts(sample));
});

async function makeTreeInto(dir, files) {
  const { writeFile, mkdir } = await import("node:fs/promises");
  const { dirname } = await import("node:path");
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(dir, path)), { recursive: true });
    await writeFile(join(dir, path), content);
  }
}

test("summarize counts each status and gives NOT RUN for no run", () => {
  assert.deepEqual(summarize([{ status: "pass" }, { status: "fail" }, { status: "ungraded" }, { status: "error" }, { status: "pass" }]), {
    runs: 5,
    pass: 2,
    fail: 1,
    ungraded: 1,
    error: 1,
    notRun: 0,
  });
  assert.deepEqual(summarize([{ status: "not run" }]), { runs: 1, pass: 0, fail: 0, ungraded: 0, error: 0, notRun: 1 });
});

test("runEval runs each case, grades it and writes the summary and the transcripts", async () => {
  await withFakeClient(async (bin) => {
    const root = await makeTree({ ...reviewCase, ...buildCase() });
    try {
      const env = { ...process.env, EVAL_CLAUDE_BIN: join(bin, "bin/claude"), FAKE_ANSWER: answer({ verdict: "BLOCKED", unverified: ["validate"] }) };
      const summary = await runEval({ root, cases: ["review-x", "build-x"], runs: 2, client: "claude", label: "t1", commit: "abc", dirty: false, clientVersion: "9.9", env, save: true, date: "2026-12-08" });
      assert.equal(summary.label, "t1");
      assert.equal(summary.commit, "abc");
      assert.equal(summary.client, "claude");
      assert.equal(summary.clientVersion, "9.9");
      assert.equal(summary.dirty, false);
      assert.equal(summary.date, "2026-12-08");
      assert.deepEqual(summary.cases["review-x"].totals, { runs: 2, pass: 2, fail: 0, ungraded: 0, error: 0, notRun: 0 });
      assert.deepEqual(summary.cases["build-x"].totals, { runs: 2, pass: 0, fail: 2, ungraded: 0, error: 0, notRun: 0 });
      assert.equal(summary.cases["review-x"].runs[0].model, "model-x");
      const saved = JSON.parse(await readFile(join(root, "evals/baselines/t1.json"), "utf8"));
      assert.deepEqual(saved, summary);
      const transcript = await readFile(join(root, "dist/evals/t1/review-x-1.txt"), "utf8");
      assert.match(transcript, /"type":"result"[\s\S]*BLOCKED/);

      const failing = await runEval({ root, cases: ["review-x"], runs: 1, client: "claude", label: "t2", commit: "abc", env: { ...env, FAKE_MODE: "fail" } });
      assert.equal(failing.cases["review-x"].runs[0].status, "error");
      assert.equal(failing.cases["review-x"].runs[0].error, "the client stopped with exit code 3");
      await assert.rejects(stat(join(root, "evals/baselines/t2.json")));

      const notRun = await runEval({ root, cases: ["review-x"], runs: 1, client: "claude", label: "t3", commit: "abc", env: { ...env, EVAL_CLAUDE_BIN: "/no/such" } });
      assert.equal(notRun.cases["review-x"].runs[0].status, "not run");
    } finally {
      await removeTree(root);
    }
  });
});

test("the CLI records if the skills, cases or scripts have uncommitted changes", async () => {
  await withFakeClient(async (bin) => {
    const root = await makeTree({ ...reviewCase, "scripts/tool.mjs": "export {};\n" });
    try {
      const git = (...args) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], { cwd: root, encoding: "utf8" });
      git("init", "-q");
      git("add", ".");
      git("commit", "-q", "-m", "init");
      const env = { ...process.env, EVAL_CLAUDE_BIN: join(bin, "bin/claude"), FAKE_ANSWER: answer({ verdict: "APPROVE" }) };
      const run = async (label) => {
        spawnSync(process.execPath, [script, "--root", root, "--runs", "1", "--label", label, "--save"], { encoding: "utf8", env });
        return JSON.parse(await readFile(join(root, `evals/baselines/${label}.json`), "utf8"));
      };
      const first = await run("first");
      assert.equal(first.dirty, false);
      assert.equal(first.commit, git("rev-parse", "HEAD").stdout.trim());
      assert.equal((await run("second")).dirty, false, "a saved baseline is not a change");
      for (const [path, text] of [["skills/dk-review/SKILL.md", "---\nname: dk-review\n---\nChanged.\n"], ["evals/review-x/workdir/pr/diff.patch", "changed\n"], ["scripts/tool.mjs", "export const x = 1;\n"]]) {
        await makeTreeInto(root, { [path]: text });
        assert.equal((await run("changed")).dirty, true, path);
        git("checkout", "-q", "--", path);
      }
    } finally {
      await removeTree(root);
    }
  });
});

test("the CLI prints usage for bad arguments and runs the given cases", async () => {
  await withFakeClient(async (bin) => {
    const root = await makeTree(reviewCase);
    try {
      const bad = spawnSync(process.execPath, [script, "--runs", "x"], { encoding: "utf8" });
      assert.equal(bad.status, 2);
      assert.match(bad.stderr, /Usage: node scripts\/eval\.mjs/);
      const unknown = spawnSync(process.execPath, [script, "--what"], { encoding: "utf8" });
      assert.equal(unknown.status, 2);
      const env = { ...process.env, EVAL_CLAUDE_BIN: join(bin, "bin/claude"), FAKE_ANSWER: answer({ verdict: "APPROVE" }) };
      const ok = spawnSync(process.execPath, [script, "--root", root, "--case", "review-x", "--runs", "1", "--label", "cli", "--commit", "abc"], { encoding: "utf8", env });
      assert.equal(ok.status, 1, ok.stderr);
      assert.match(ok.stdout, /review-x: 0 pass, 1 fail, 0 ungraded, 0 error, 0 not run of 1 run/);
      const all = spawnSync(process.execPath, [script, "--root", root, "--runs", "1", "--label", "cli2", "--commit", "abc", "--save"], { encoding: "utf8", env: { ...env, FAKE_ANSWER: answer({ verdict: "BLOCKED", unverified: ["validate"] }) } });
      assert.equal(all.status, 0, all.stderr);
      assert.match(all.stdout, /review-x: 1 pass/);
      assert.match(all.stdout, /evals\/baselines\/cli2\.json/);
    } finally {
      await removeTree(root);
    }
  });
});

// A case with a set of installed skills, for the route and the files grades.
const routeCase = {
  "skills/dk/SKILL.md": "---\nname: dk\n---\nRoute.\n",
  "skills/dk-debug/SKILL.md": "---\nname: dk-debug\n---\nDebug.\n",
  "skills/dk-optimize/SKILL.md": "---\nname: dk-optimize\n---\nOptimize.\n",
  "evals/route-x/case.json": JSON.stringify({
    skills: ["dk", "dk-debug"],
    prompt: "A test fails at random.",
    tools: ["Read"],
    grade: { type: "route", primary: "dk-debug" },
  }),
  "evals/route-x/workdir/src/a.mjs": "export const a = 1;\n",
  "evals/files-x/case.json": JSON.stringify({
    skill: "dk-debug",
    prompt: "Find the cause.",
    tools: ["Read", "Edit"],
    grade: { type: "files", unchanged: ["src/a.mjs"] },
  }),
  "evals/files-x/workdir/src/a.mjs": "export const a = 1;\n",
};

const routeAnswer = (obj) => `Text.\n\n\`\`\`json\n${JSON.stringify(obj)}\n\`\`\`\n`;

test("loadCase accepts a list of skills, but not skill and skills together or neither", async () => {
  const root = await makeTree({
    ...routeCase,
    "evals/both/case.json": JSON.stringify({ skill: "dk", skills: ["dk"], prompt: "p", grade: { type: "route" } }),
    "evals/empty/case.json": JSON.stringify({ skills: [], prompt: "p", grade: { type: "route" } }),
    "evals/badlist/case.json": JSON.stringify({ skills: ["dk", 3], prompt: "p", grade: { type: "route" } }),
  });
  try {
    assert.deepEqual((await loadCase(root, "route-x")).skills, ["dk", "dk-debug"]);
    for (const id of ["both", "empty", "badlist"]) {
      await assert.rejects(loadCase(root, id), new RegExp(`evals/${id}/case.json: a case needs skill or skills, prompt and grade`));
    }
  } finally {
    await removeTree(root);
  }
});

test("prepareWorkdir copies each listed skill to skills/<name>/ and leaves out the others", async () => {
  const root = await makeTree(routeCase);
  const work = await prepareWorkdir(root, await loadCase(root, "route-x"));
  try {
    assert.equal(await readFile(join(work, "skills/dk/SKILL.md"), "utf8"), "---\nname: dk\n---\nRoute.\n");
    assert.ok(await stat(join(work, "skills/dk-debug/SKILL.md")));
    await assert.rejects(stat(join(work, "skills/dk-optimize")));
    await assert.rejects(stat(join(work, "skill")));
    assert.equal(await readFile(join(work, "src/a.mjs"), "utf8"), "export const a = 1;\n");
  } finally {
    await removeTree(work);
    await removeTree(root);
  }
});

test("buildPrompt for a set of skills points to the skills folder", () => {
  const prompt = buildPrompt({ skills: ["dk", "dk-debug"], prompt: "Do it." });
  assert.match(prompt, /skills\/ holds the installed skills/);
  assert.doesNotMatch(prompt, /skill\/SKILL\.md/);
  assert.match(prompt, /Do it\.$/);
});

test("gradeRoute checks the primary skill and the missing skills", () => {
  const grade = { type: "route", primary: "dk-debug" };
  assert.equal(gradeRoute(routeAnswer({ primary: "dk-debug", supporting: [], missing: [] }), grade).status, "pass");
  assert.equal(gradeRoute(routeAnswer({ primary: "`dk-debug`" }), grade).status, "pass");
  assert.equal(gradeRoute(routeAnswer({ primary: "DK-Debug" }), grade).status, "pass");
  const wrong = gradeRoute(routeAnswer({ primary: "dk-build" }), grade);
  assert.deepEqual([wrong.status, wrong.parts, wrong.primary], ["fail", { primary: false, missing: true }, "dk-build"]);

  const missing = { type: "route", primaryNot: "dk-optimize", missingIncludes: "dk-optimize" };
  assert.equal(gradeRoute(routeAnswer({ primary: "dk-debug", missing: ["dk-optimize"] }), missing).status, "pass");
  assert.deepEqual(gradeRoute(routeAnswer({ primary: "dk-optimize", missing: ["dk-optimize"] }), missing).parts, { primary: false, missing: true });
  assert.deepEqual(gradeRoute(routeAnswer({ primary: "dk-debug", missing: [] }), missing).parts, { primary: true, missing: false });
  const pattern = { type: "route", primaryNot: "dk-optimize", missingIncludes: "optimi|perf" };
  assert.equal(gradeRoute(routeAnswer({ primary: "dk-build", missing: ["dk-perf"] }), pattern).status, "pass");
  assert.equal(gradeRoute(routeAnswer({ primary: "dk-build", missing: ["A Performance skill"] }), pattern).status, "pass");
  assert.equal(gradeRoute(routeAnswer({ primary: "dk-build", missing: ["dk-docs"] }), pattern).status, "fail");

  for (const text of ["no block", routeAnswer({ supporting: [] }), routeAnswer({ primary: "dk", missing: "x" }), "```json\n{\n```"]) {
    assert.equal(gradeRoute(text, grade).status, "ungraded");
  }
});

test("gradeRoute can ask that no supporting skill matches a pattern", () => {
  const grade = { type: "route", primary: "dk-build", supportingExcludes: "dk-(spec|plan|review)" };
  assert.deepEqual(gradeRoute(routeAnswer({ primary: "dk-build", supporting: [] }), grade).parts, { primary: true, missing: true, supporting: true });
  assert.equal(gradeRoute(routeAnswer({ primary: "dk-build" }), grade).status, "pass");
  const extra = gradeRoute(routeAnswer({ primary: "dk-build", supporting: ["`dk-plan`", "dk-docs"] }), grade);
  assert.deepEqual([extra.status, extra.parts], ["fail", { primary: true, missing: true, supporting: false }]);
  assert.equal(gradeRoute(routeAnswer({ primary: "dk-build", supporting: "dk-plan" }), grade).status, "ungraded");
});

test("gradeFiles checks unchanged files and file patterns in the result", async () => {
  const root = await makeTree({ ...routeCase, "evals/files-x/workdir/AGENTS.md": "Use dk-setup.\nTests: npm test\n" });
  const work = await makeTree({ "src/a.mjs": "export const a = 1;\n", "AGENTS.md": "Use dk-init.\nTests: npm test\n" });
  try {
    const c = { id: "files-x", grade: { type: "files", unchanged: ["src/a.mjs"], matches: { "AGENTS.md": "dk-init" }, excludes: { "AGENTS.md": "dk-setup" } } };
    assert.deepEqual(await gradeFiles(root, c, work), { status: "pass", parts: { unchanged: true, matches: true, excludes: true } });

    const changed = { ...c, grade: { ...c.grade, unchanged: ["src/a.mjs", "AGENTS.md"] } };
    assert.equal((await gradeFiles(root, changed, work)).parts.unchanged, false);
    const noMatch = { ...c, grade: { type: "files", matches: { "AGENTS.md": "dk-plan" }, excludes: { "AGENTS.md": "dk-init" } } };
    assert.deepEqual((await gradeFiles(root, noMatch, work)).parts, { unchanged: true, matches: false, excludes: false });
    const gone = { ...c, grade: { type: "files", unchanged: ["src/gone.mjs"], matches: { "gone.md": "x" } } };
    assert.deepEqual((await gradeFiles(root, gone, work)).parts, { unchanged: false, matches: false, excludes: true });
  } finally {
    await removeTree(work);
    await removeTree(root);
  }
});

test("runEval grades a route case from the answer and a files case from the files", async () => {
  await withFakeClient(async (bin) => {
    const root = await makeTree(routeCase);
    try {
      const env = { ...process.env, EVAL_CLAUDE_BIN: join(bin, "bin/claude"), FAKE_ANSWER: routeAnswer({ primary: "dk-debug", supporting: [], missing: [] }) };
      const summary = await runEval({ root, cases: ["route-x", "files-x"], runs: 1, client: "claude", label: "r1", commit: "abc", env });
      assert.equal(summary.cases["route-x"].runs[0].status, "pass");
      assert.deepEqual(summary.cases["route-x"].skills, ["dk", "dk-debug"]);
      assert.equal(summary.cases["files-x"].runs[0].status, "pass");
      assert.equal(summary.cases["files-x"].skill, "dk-debug");
    } finally {
      await removeTree(root);
    }
  });
});

test("parseClaude reports the tokens, the time and the turns of a run", async () => {
  const { parseClaude } = await import("../scripts/eval.mjs");
  const out = [
    JSON.stringify({ type: "system" }),
    JSON.stringify({ type: "result", result: "ok", total_cost_usd: 0.5, duration_ms: 1200, num_turns: 4, usage: { input_tokens: 3, output_tokens: 40, cache_read_input_tokens: 100, cache_creation_input_tokens: 20 }, modelUsage: { "m-1": {} } }),
  ].join("\n");
  const r = parseClaude(out);
  assert.equal(r.ok, true);
  assert.equal(r.durationMs, 1200);
  assert.equal(r.numTurns, 4);
  assert.deepEqual(r.tokens, { input: 3, output: 40, cacheRead: 100, cacheCreate: 20 });
  const bare = parseClaude(JSON.stringify({ type: "result", result: "ok" }));
  assert.equal(bare.durationMs, null);
  assert.equal(bare.numTurns, null);
  assert.equal(bare.tokens, null);
});
