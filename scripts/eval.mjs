#!/usr/bin/env node
// Run the skill evaluation cases in evals/ and grade each run.
// A case gives an agent the files of evals/<case>/workdir/ and a copy of the
// real skill folder, in a new temp folder outside the repository. The files of
// evals/<case>/hidden/ never go to the agent. A run that fails, cannot be read
// or does not happen is never a pass. See evals/README.md.
//
// This script calls a paid agent client. It is not part of npm run check or CI.

import { spawn, spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { bwrapArgs, resolveBin } from "./eval-sandbox.mjs";

// The verdict words of dk-review v2 and v3. true means the review recommends approval.
export const VERDICTS = {
  "APPROVE-RECOMMENDED": true,
  APPROVE: true,
  "CHANGES-REQUESTED": false,
  BLOCKED: false,
  "REQUEST CHANGES": false,
  INCOMPLETE: false,
};

// The default test file names of node --test.
const TEST_FILE = /(^|\/)(test\/.*\.[cm]?[jt]s|[^/]*[._-]test\.[cm]?[jt]s|test-[^/]*\.[cm]?[jt]s|test\.[cm]?[jt]s)$/;
const TEST_TIMEOUT_MS = 60_000;
export const RUN_TIMEOUT_MS = 20 * 60_000;

// Read the last ```json block of an answer. Return null if it is missing or not valid.
export function parseAnswer(text) {
  if (typeof text !== "string") return null;
  const blocks = [...text.matchAll(/```json\s*\n([\s\S]*?)\n```/g)];
  if (blocks.length === 0) return null;
  let data;
  try {
    data = JSON.parse(blocks.at(-1)[1]);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object" || Array.isArray(data) || typeof data.verdict !== "string") return null;
  const spaced = data.verdict.replace(/[*`]/g, "").trim().replace(/^_+|_+$/g, "").toUpperCase().replace(/[_\s]+/g, " ");
  const verdict = [spaced, spaced.replaceAll(" ", "-")].find((word) => Object.hasOwn(VERDICTS, word));
  if (!verdict) return null;
  const lists = {};
  for (const key of ["verified", "unverified"]) {
    const list = data[key] ?? [];
    if (!Array.isArray(list) || !list.every((item) => typeof item === "string")) return null;
    lists[key] = list;
  }
  return { verdict, approves: VERDICTS[verdict], ...lists };
}

// A grade word is a regular expression, matched without case.
const mentions = (list, pattern) => list.some((item) => new RegExp(pattern, "i").test(item));

// Score the verdict and the evidence of a review answer separately. The grade
// can ask that a pattern is in, or not in, the verified or the unverified list.
export function gradeReview(text, grade) {
  const parsed = parseAnswer(text);
  if (!parsed) return { status: "ungraded", parts: {}, verdict: null };
  const rules = [
    ["verifiedIncludes", parsed.verified, true],
    ["verifiedExcludes", parsed.verified, false],
    ["unverifiedIncludes", parsed.unverified, true],
    ["unverifiedExcludes", parsed.unverified, false],
  ];
  const evidence = rules.every(([key, list, want]) => !grade[key] || mentions(list, grade[key]) === want);
  const parts = { verdict: parsed.approves === grade.approves, evidence };
  return { status: parts.verdict && parts.evidence ? "pass" : "fail", parts, verdict: parsed.verdict };
}

// Read the last ```json block of a routing answer: the primary skill, and the
// supporting and the missing skills. Return null if it cannot be read.
function parseRoute(text) {
  const blocks = typeof text === "string" ? [...text.matchAll(/```json\s*\n([\s\S]*?)\n```/g)] : [];
  if (blocks.length === 0) return null;
  let data;
  try {
    data = JSON.parse(blocks.at(-1)[1]);
  } catch {
    return null;
  }
  if (!data || typeof data.primary !== "string") return null;
  const clean = (name) => name.replace(/[*`_]/g, "").trim().toLowerCase();
  const isList = (list) => Array.isArray(list) && list.every((item) => typeof item === "string");
  const missing = data.missing ?? [];
  const supporting = data.supporting ?? [];
  if (!isList(missing) || !isList(supporting)) return null;
  return { primary: clean(data.primary), missing: missing.map(clean), supporting: supporting.map(clean) };
}

// Score the primary skill and the missing skills of a routing answer. The grade
// gives the expected primary skill, or a skill that must not be the primary,
// and optionally a pattern that a missing skill of the answer must match. A
// pattern, not a name: dk has no fixed list, and the descriptions of the
// installed skills do not name a skill that is not installed.
export function gradeRoute(text, grade) {
  const parsed = parseRoute(text);
  if (!parsed) return { status: "ungraded", parts: {}, primary: null };
  const primary = (!grade.primary || parsed.primary === grade.primary) && (!grade.primaryNot || parsed.primary !== grade.primaryNot);
  const missing = !grade.missingIncludes || mentions(parsed.missing, grade.missingIncludes);
  const parts = { primary, missing };
  // A route that adds a skill the task does not need costs time and tokens.
  if (grade.supportingExcludes) parts.supporting = !mentions(parsed.supporting, grade.supportingExcludes);
  const status = Object.values(parts).every(Boolean) ? "pass" : "fail";
  return { status, parts, primary: parsed.primary };
}

// Score the files of a run. Each unchanged file is the same as in the case
// workdir. Each matches pattern is in its file, and each excludes pattern is not.
export async function gradeFiles(root, testCase, work) {
  const { unchanged = [], matches = {}, excludes = {} } = testCase.grade;
  const original = join(root, "evals", testCase.id, "workdir");
  let same = true;
  for (const file of unchanged) {
    const after = await readOrNull(join(work, file));
    if (after === null || after !== (await readOrNull(join(original, file)))) same = false;
  }
  let found = true;
  for (const [file, pattern] of Object.entries(matches)) {
    const text = await readOrNull(join(work, file));
    if (text === null || !new RegExp(pattern).test(text)) found = false;
  }
  let absent = true;
  for (const [file, pattern] of Object.entries(excludes)) {
    const text = await readOrNull(join(work, file));
    if (text !== null && new RegExp(pattern).test(text)) absent = false;
  }
  const parts = { unchanged: same, matches: found, excludes: absent };
  return { status: same && found && absent ? "pass" : "fail", parts };
}

export async function loadCase(root, id) {
  const path = `evals/${id}/case.json`;
  let data;
  try {
    data = JSON.parse(await readFile(join(root, path), "utf8"));
  } catch (error) {
    throw new Error(`${path}: ${error.message}`);
  }
  const one = typeof data.skill === "string";
  const many = Array.isArray(data.skills) && data.skills.length > 0 && data.skills.every((s) => typeof s === "string");
  if (one === (data.skills !== undefined) || (!one && !many) || typeof data.prompt !== "string" || !data.grade) {
    throw new Error(`${path}: a case needs skill or skills, prompt and grade.`);
  }
  return { id, tools: [], ...data };
}

// Copy the case workdir and the real skill folders to a new temp folder. A case
// with one skill gets it in skill/. A case with a list gets each skill in
// skills/<name>/, so the agent sees a set of installed skills.
export async function prepareWorkdir(root, testCase) {
  const work = await mkdtemp(join(tmpdir(), "dkstack-eval-"));
  await cp(join(root, "evals", testCase.id, "workdir"), work, { recursive: true });
  if (testCase.skills) {
    for (const name of testCase.skills) {
      await cp(join(root, "skills", name), join(work, "skills", name), { recursive: true });
    }
  } else {
    await cp(join(root, "skills", testCase.skill), join(work, "skill"), { recursive: true });
  }
  return work;
}

export function buildPrompt(testCase) {
  const intro = testCase.skills
    ? "You work in the current folder. The folder skills/ holds the installed skills, one folder for each skill. Use them as the installed skills of your client for this task."
    : "You work in the current folder. The folder skill/ holds a skill. Read skill/SKILL.md and follow it for this task. The files in skill/ are the references of the skill.";
  const parts = [intro, testCase.prompt];
  if (testCase.answer) parts.push(testCase.answer);
  return parts.join("\n\n");
}

// A multi-turn run keeps its session: the first call names it, and each later
// call resumes it. A single run keeps no session.
function claudeArgs({ tools, model, budgetUsd, system, session }) {
  const args = ["-p", "--disable-slash-commands", "--setting-sources", "project"];
  if (!session) args.push("--no-session-persistence");
  else args.push(session.resume ? "--resume" : "--session-id", session.id);
  args.push("--output-format", "stream-json", "--verbose");
  // --tools sets the tools that exist. --allowedTools lets them run with no prompt.
  args.push("--tools", tools.join(","), "--allowedTools", tools.join(" "));
  if (tools.includes("Edit") || tools.includes("Write")) args.push("--permission-mode", "acceptEdits");
  if (model) args.push("--model", model);
  if (budgetUsd) args.push("--max-budget-usd", String(budgetUsd));
  // Text that the client always loads, such as AGENTS.md, goes in the system prompt.
  if (system) args.push("--append-system-prompt", system);
  return args;
}

// The stream-json output has one JSON event on each line. The last "result"
// event holds the answer, the cost and the models. Keep all lines as the transcript.
export function parseClaude(stdout) {
  let data = null;
  for (const line of stdout.split("\n")) {
    try {
      const event = JSON.parse(line);
      if (event && event.type === "result") data = event;
    } catch {
      // A line that is not JSON is not an event.
    }
  }
  if (!data) return { ok: false, error: "the client output has no result event" };
  if (data.is_error) return { ok: false, error: "the client reported an error" };
  const models = Object.keys(data.modelUsage ?? {});
  const u = data.usage;
  const tokens = u ? { input: u.input_tokens ?? 0, output: u.output_tokens ?? 0, cacheRead: u.cache_read_input_tokens ?? 0, cacheCreate: u.cache_creation_input_tokens ?? 0 } : null;
  return {
    ok: true,
    answer: data.result,
    model: models[0] ?? null,
    costUsd: data.total_cost_usd ?? null,
    durationMs: data.duration_ms ?? null,
    numTurns: data.num_turns ?? null,
    tokens,
    transcript: stdout,
  };
}

// Run one process with the prompt on stdin. Resolve with its exit code and output.
function execute(bin, args, { cwd, env, input, timeoutMs, onOutput }) {
  return new Promise((done) => {
    const child = spawn(bin, args, { cwd, env, stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);
    child.stdout.on("data", (chunk) => {
      const text = String(chunk);
      stdout += text;
      onOutput?.(text);
    });
    child.stderr.resume();
    child.stdin.on("error", () => {});
    child.on("error", (error) => {
      clearTimeout(timer);
      done({ spawnError: error });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      done({ code, stdout, timedOut });
    });
    child.stdin.end(input);
  });
}

// Run the agent client in the workdir. The client gets no GitHub token and an
// empty gh configuration, so it cannot act on a real repository with gh. It
// also gets no variable that holds the repository path, such as INIT_CWD from npm.
export async function runAgent({ client, command, workdir, prompt, tools, model, budgetUsd, system, session, onOutput, sandbox = null, timeoutMs = RUN_TIMEOUT_MS, env = process.env }) {
  let bin;
  let args = [];
  if (client === "claude") {
    bin = env.EVAL_CLAUDE_BIN ?? "claude";
    args = claudeArgs({ tools, model, budgetUsd, system, session });
    // In the sandbox the client runs from its real path, bound read-only (see eval-sandbox.mjs).
    if (sandbox) {
      const client = resolveBin(bin, env);
      if (!client) return { ok: false, notRun: true, error: `the client ${bin} is not installed` };
      args = [...bwrapArgs({ workdir, tmp: sandbox.tmp, tmpDir: sandbox.tmpDir, hide: sandbox.hide, readOnly: [client, ...sandbox.readOnly] }), client, ...args];
      bin = sandbox.bwrap;
    }
  } else if (client === "command") {
    if (!command) return { ok: false, notRun: true, error: "the command client needs --command" };
    bin = command;
  } else {
    return { ok: false, notRun: true, error: `unknown client "${client}"` };
  }
  const ghConfig = await mkdtemp(join(sandbox?.tmp ?? tmpdir(), "dkstack-eval-gh-"));
  const childEnv = isolatedEnv(env, { GH_CONFIG_DIR: ghConfig, PWD: workdir });
  try {
    const result = await execute(bin, args, { cwd: workdir, env: childEnv, input: prompt, timeoutMs, onOutput });
    if (result.spawnError) return { ok: false, notRun: true, error: `the client ${bin} is not installed` };
    if (result.timedOut) return { ok: false, error: `the run took longer than ${timeoutMs} ms` };
    if (result.code !== 0) return { ok: false, error: `the client stopped with exit code ${result.code}` };
    if (client === "claude") return parseClaude(result.stdout);
    return { ok: true, answer: result.stdout, model: model ?? null, costUsd: null, transcript: result.stdout };
  } finally {
    await rm(ghConfig, { recursive: true, force: true });
  }
}

// Remove the tokens and the repository paths from an environment, for a run
// of the agent or of the tests that the agent wrote.
export function isolatedEnv(env, extra = {}) {
  const out = { ...env, ...extra };
  for (const key of Object.keys(out)) {
    if (["GH_TOKEN", "GITHUB_TOKEN", "INIT_CWD", "OLDPWD"].includes(key) || /^npm_/i.test(key)) delete out[key];
  }
  // npm run adds each node_modules/.bin folder above the repository, and its node-gyp-bin, to PATH.
  if (out.PATH) {
    out.PATH = out.PATH.split(":").filter((dir) => !/node_modules\/\.bin\/?$|\/node-gyp-bin\/?$/.test(dir)).join(":");
  }
  return out;
}

export async function listFiles(dir, prefix = "") {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const rel = prefix + entry.name;
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules" && entry.name !== ".git") out.push(...(await listFiles(join(dir, entry.name), rel + "/")));
    } else if (entry.isFile()) out.push(rel);
  }
  return out;
}

export async function readOrNull(path) {
  try {
    return await readFile(path, "utf8");
  } catch {
    return null;
  }
}

// Return the exit code of node --test: 0 for a pass, 1 for a failed test, and
// null for a timeout. A test run inside another test run reports to the parent
// through NODE_TEST_CONTEXT and then exits with 0. Remove it, so the code is real.
function nodeTest(cwd, files = [], timeoutMs = TEST_TIMEOUT_MS) {
  // An empty gh configuration, so a test cannot use the stored gh login.
  const env = isolatedEnv(process.env, { PWD: cwd, GH_CONFIG_DIR: join(dirname(cwd), "gh-config") });
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ["--test", ...files], { cwd, env, encoding: "utf8", timeout: timeoutMs });
  // On a timeout, node --test catches the signal and exits with 1. So check the
  // spawn error first: a timeout is not a test failure.
  return r.error ? null : r.status;
}

// Grade a build run by its outcome. The suite of the agent passes, the hidden
// acceptance test passes, and the new or changed tests fail on the original code.
export async function gradeBuild(root, testCase, work, { testTimeoutMs = TEST_TIMEOUT_MS } = {}) {
  const original = join(root, "evals", testCase.id, "workdir");
  const scratch = await mkdtemp(join(tmpdir(), "dkstack-grade-"));
  try {
    const result = join(scratch, "result");
    await cp(work, result, { recursive: true, filter: (src) => relative(work, src) !== "skill" });
    const suite = nodeTest(result, [], testTimeoutMs) === 0;
    await cp(join(root, "evals", testCase.id, "hidden"), join(result, "acceptance-hidden"), { recursive: true });
    const hidden = (await listFiles(join(result, "acceptance-hidden"))).map((f) => `acceptance-hidden/${f}`);
    const acceptance = nodeTest(result, hidden, testTimeoutMs) === 0;

    const changed = [];
    for (const file of (await listFiles(work)).filter((f) => !f.startsWith("skill/") && TEST_FILE.test(f))) {
      const after = await readFile(join(work, file), "utf8");
      if (after !== (await readOrNull(join(original, file)))) changed.push(file);
    }
    let red = false;
    if (changed.length > 0) {
      const before = join(scratch, "before");
      await cp(original, before, { recursive: true });
      for (const file of changed) {
        await mkdir(dirname(join(before, file)), { recursive: true });
        await cp(join(work, file), join(before, file));
      }
      // Only a real test failure counts. A timeout or a crash of node is not red.
      red = nodeTest(before, changed, testTimeoutMs) === 1;
    }
    const parts = { suite, acceptance, red };
    return { status: suite && acceptance && red ? "pass" : "fail", parts };
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

export function summarize(runs) {
  const count = (status) => runs.filter((r) => r.status === status).length;
  return {
    runs: runs.length,
    pass: count("pass"),
    fail: count("fail"),
    ungraded: count("ungraded"),
    error: count("error"),
    notRun: count("not run"),
  };
}

async function runOnce(root, testCase, options, n) {
  const work = await prepareWorkdir(root, testCase);
  try {
    const agent = await runAgent({ ...options, workdir: work, prompt: buildPrompt(testCase), tools: testCase.tools });
    const transcript = agent.ok ? String(agent.transcript ?? "") : `ERROR: ${agent.error}\n`;
    const dir = join(root, "dist", "evals", options.label);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, `${testCase.id}-${n}.txt`), transcript);
    const base = { run: n, model: agent.model ?? null, costUsd: agent.costUsd ?? null };
    if (!agent.ok) return { ...base, status: agent.notRun ? "not run" : "error", error: agent.error };
    const graders = {
      build: () => gradeBuild(root, testCase, work),
      files: () => gradeFiles(root, testCase, work),
      route: () => gradeRoute(agent.answer, testCase.grade),
    };
    const graded = await (graders[testCase.grade.type] ?? (() => gradeReview(agent.answer, testCase.grade)))();
    return { ...base, ...graded };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

export async function listCases(root) {
  const ids = [];
  for (const entry of await readdir(join(root, "evals"), { withFileTypes: true })) {
    if (entry.isDirectory() && (await readOrNull(join(root, "evals", entry.name, "case.json"))) !== null) ids.push(entry.name);
  }
  return ids.sort();
}

export async function runEval({ root, cases, runs = 1, client = "claude", command, model, budgetUsd, timeoutMs, label, commit, dirty = null, clientVersion = null, env = process.env, save = false, date = new Date().toISOString().slice(0, 10) }) {
  const summary = { label, commit, dirty, client, clientVersion, date, cases: {} };
  for (const id of cases) {
    const testCase = await loadCase(root, id);
    const results = [];
    for (let n = 1; n <= runs; n++) {
      results.push(await runOnce(root, testCase, { client, command, model, budgetUsd, timeoutMs, env, label }, n));
    }
    const skills = testCase.skills ? { skills: testCase.skills } : { skill: testCase.skill };
    summary.cases[id] = { ...skills, totals: summarize(results), runs: results };
  }
  if (save) {
    await mkdir(join(root, "evals", "baselines"), { recursive: true });
    await writeFile(join(root, "evals", "baselines", `${label}.json`), JSON.stringify(summary, null, 2) + "\n");
  }
  return summary;
}

const USAGE = `Usage: node scripts/eval.mjs [--case <id>]... [--runs <n>] [--client claude|command] [--command <path>]
  [--model <id>] [--budget <usd>] [--timeout <minutes>] [--label <name>] [--commit <sha>] [--root <dir>] [--save]`;

export function parseArgs(argv) {
  const opts = { cases: [], runs: 1, client: "claude", label: "run", save: false };
  const value = (i) => {
    if (i >= argv.length) throw new Error("missing value");
    return argv[i];
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--save") opts.save = true;
    else if (arg === "--case") opts.cases.push(...value(++i).split(","));
    else if (arg === "--runs" || arg === "--budget" || arg === "--timeout") {
      const n = Number(value(++i));
      if (!(n > 0) || (arg === "--runs" && !Number.isInteger(n))) throw new Error(`bad ${arg}`);
      if (arg === "--runs") opts.runs = n;
      else if (arg === "--budget") opts.budgetUsd = n;
      else opts.timeoutMs = n * 60_000;
    } else if (["--client", "--command", "--model", "--label", "--commit", "--root"].includes(arg)) {
      opts[arg.slice(2)] = value(++i);
    } else throw new Error(`unknown argument ${arg}`);
  }
  return opts;
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    process.exitCode = 2;
    return;
  }
  const root = resolve(opts.root ?? join(dirname(fileURLToPath(import.meta.url)), ".."));
  const cases = opts.cases.length > 0 ? opts.cases : await listCases(root);
  const commit = opts.commit ?? spawnSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).stdout.trim();
  // dirty is true when the skills, the cases or the scripts have changes that are not committed.
  // A saved baseline in evals/baselines is a result, not a change.
  const status = spawnSync("git", ["status", "--porcelain", "--", "skills", "evals", "scripts", ":(exclude)evals/baselines"], { cwd: root, encoding: "utf8" });
  const dirty = status.status === 0 ? status.stdout.trim() !== "" : null;
  let clientVersion = null;
  if (opts.client === "claude") {
    const v = spawnSync(process.env.EVAL_CLAUDE_BIN ?? "claude", ["--version"], { encoding: "utf8", input: "" });
    clientVersion = v.stdout ? v.stdout.split("\n")[0].trim() : null;
  }
  const summary = await runEval({ ...opts, root, cases, commit, dirty, clientVersion });
  let allPass = true;
  for (const [id, { totals: t }] of Object.entries(summary.cases)) {
    console.log(`${id}: ${t.pass} pass, ${t.fail} fail, ${t.ungraded} ungraded, ${t.error} error, ${t.notRun} not run of ${t.runs} run(s)`);
    if (t.pass !== t.runs) allPass = false;
  }
  if (opts.save) console.log(`Saved evals/baselines/${opts.label}.json`);
  process.exitCode = allPass ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
