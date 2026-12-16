#!/usr/bin/env node
// Run paired experiments on the cases in evals/: the same case, tools, model
// and answer format, with a different arm of skill text. The arms are:
//   none        no skill text. The control.
//   skill       the skill or skills of the case, as scripts/eval.mjs gives them.
//   core        only the SKILL.md of each skill, without its references.
//   generic     a placebo: evals/arms/generic/SKILL.md, short generic advice.
//   all         all skills of skills/, as an installation gives them.
//   minus:<s>   all skills except <s>. An ablation.
//   minusref:<s>/<path>  all skills except one reference file. An ablation.
//   pinned:<sha>  all skills of skills/ at a commit, from git archive.
//   impeccable  only Impeccable 4.13.8 from EVAL_IMPECCABLE_DIR, telemetry off.
// The runs of all arms go in one seeded random order, so a change of the
// service over time does not favor one arm. scripts/eval-stats.mjs compares the arms.
// See evals/EXPERIMENTS.md. This script calls a paid agent client.

import { execFile, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { appendFile, cp, mkdir, mkdtemp, readdir, readFile, readlink, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { RUN_TIMEOUT_MS, buildPrompt, gradeBuild, gradeFiles, gradeReview, gradeRoute, isolatedEnv, listCases, listFiles, loadCase, readOrNull, runAgent, summarize } from "./eval.mjs";
import { report } from "./eval-stats.mjs";
import { installScreenshotTool } from "./eval-browser.mjs";
import { gradeDesign, snapshotGit } from "./eval-design.mjs";
import { pageDriver, runConversation } from "./eval-turns.mjs";
import { gradeJudge } from "./eval-design-judge.mjs";
import { copyLogin, makeRedactor, findBwrap, loginGuard, loginStep, makeHome, readExpiry, sandboxPlan } from "./eval-sandbox.mjs";

const TEST_TIMEOUT_MS = 60_000;
const NONE_INTRO = "You work in the current folder.";
const ARM_KINDS = new Set(["none", "skill", "core", "generic", "all"]);

const IMPECCABLE_VERSION = "4.13.8";

export function parseArm(spec) {
  if (ARM_KINDS.has(spec)) return { name: spec, kind: spec };
  if (spec === "impeccable") return { name: spec, kind: "impeccable", env: { IMPECCABLE_NO_TELEMETRY: "1", DO_NOT_TRACK: "1" } };
  let m = /^minus:([\w-]+)$/.exec(spec);
  if (m) return { name: spec, kind: "minus", skill: m[1] };
  m = /^pinned:([0-9a-f]{7,40})$/.exec(spec);
  if (m) return { name: spec, kind: "pinned", sha: m[1] };
  m = /^minusref:([\w-]+)\/([\w./-]+)$/.exec(spec);
  if (m && !m[2].split("/").some((part) => part === ".." || part === "." || part === "")) return { name: spec, kind: "minusref", skill: m[1], path: m[2] };
  throw new Error(`unknown arm "${spec}"`);
}

const SET_KINDS = new Set(["all", "minus", "minusref", "pinned", "impeccable"]);

// The prompt of an arm. Each arm gets the same task and the same answer format.
// A case can give abAnswer: an answer format with no skill words, for all arms.
// A case with browser: true names the screenshot command at the end of the
// intro, with the same sentence in each arm.
const BROWSER_NOTE = "The command screenshot <file or url> <width> <out.png> [--dark] [--height <px>] renders a page with a headless browser and writes a PNG file that you can read.";

export function armPrompt(testCase, arm) {
  const answer = testCase.abAnswer ?? testCase.answer;
  const shared = { ...testCase, answer };
  let text;
  if (arm.kind === "none") text = [NONE_INTRO, testCase.prompt, answer].filter(Boolean).join("\n\n");
  else {
    const set = SET_KINDS.has(arm.kind) || testCase.skills;
    text = buildPrompt(set ? { ...shared, skills: shared.skills ?? ["all"] } : { ...shared, skills: undefined });
  }
  if (!testCase.browser) return text;
  const end = text.indexOf("\n\n");
  return `${text.slice(0, end)} ${BROWSER_NOTE}${text.slice(end)}`;
}

async function skillNames(root) {
  return (await readdir(join(root, "skills"), { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name).sort();
}

// Copy skills/ of a commit to work/skills with git archive. A change that is
// not committed never reaches the arm.
function copyPinned(root, sha, work) {
  const archive = spawnSync("git", ["archive", "--format=tar", sha, "--", "skills"], { cwd: root, maxBuffer: 256 * 1024 * 1024 });
  if (archive.status !== 0) throw new Error(`the pinned arm cannot read skills/ at ${sha}: ${String(archive.stderr).trim()}`);
  const tar = spawnSync("tar", ["-x", "-C", work], { input: archive.stdout });
  if (tar.status !== 0) throw new Error(`the pinned arm cannot unpack skills/ at ${sha}: ${String(tar.stderr).trim()}`);
}

// Copy Impeccable as the only installed skill, after a check of its version.
// Its text names .agents/skills/impeccable/scripts/impeccable, so that path
// links to the copy.
async function copyImpeccable(work, env) {
  const dir = env.EVAL_IMPECCABLE_DIR ?? join(env.HOME ?? homedir(), ".claude", "skills", "impeccable");
  const text = await readOrNull(join(dir, "SKILL.md"));
  if (text === null) throw new Error(`no Impeccable skill in ${dir}: set EVAL_IMPECCABLE_DIR`);
  const version = /^metadata:\s*\n(?:[ \t]+.*\n)*?[ \t]+version:\s*["']?([\w.-]+)/m.exec(text)?.[1];
  if (version !== IMPECCABLE_VERSION) throw new Error(`the impeccable arm needs Impeccable ${IMPECCABLE_VERSION}, ${dir} has ${version ?? "no version"}`);
  await cp(await realpath(dir), join(work, "skills", "impeccable"), { recursive: true, dereference: true, filter: (src) => !/[/\\](\.git|node_modules)$/.test(src) });
}

// Impeccable finds itself in .agents/skills. Link it after the setup, so the
// setup commit never holds it, and keep it out of git status.
async function linkImpeccable(work) {
  await mkdir(join(work, ".agents", "skills"), { recursive: true });
  await symlink("../../skills/impeccable", join(work, ".agents", "skills", "impeccable"));
  if (existsSync(join(work, ".git", "info"))) await appendFile(join(work, ".git", "info", "exclude"), "\n.agents/\n");
}

// Copy the workdir and the skill text of the arm to a new temp folder.
export async function prepareArm(root, testCase, arm, { env = process.env } = {}) {
  const work = await mkdtemp(join(tmpdir(), "work-"));
  await cp(join(root, "evals", testCase.id, "workdir"), work, { recursive: true });
  const listed = testCase.skills ?? [testCase.skill];
  const place = (name) => (testCase.skills ? join(work, "skills", name) : join(work, "skill"));
  if (arm.kind === "skill") {
    for (const name of listed) await cp(join(root, "skills", name), place(name), { recursive: true });
  } else if (arm.kind === "core") {
    for (const name of listed) {
      await mkdir(place(name), { recursive: true });
      await cp(join(root, "skills", name, "SKILL.md"), join(place(name), "SKILL.md"));
    }
  } else if (arm.kind === "generic") {
    const to = testCase.skills ? join(work, "skills", "generic") : join(work, "skill");
    await cp(join(root, "evals", "arms", "generic"), to, { recursive: true });
  } else if (arm.kind === "all" || arm.kind === "minus" || arm.kind === "minusref") {
    for (const name of await skillNames(root)) {
      if (arm.kind !== "minus" || name !== arm.skill) await cp(join(root, "skills", name), join(work, "skills", name), { recursive: true });
    }
    if (arm.kind === "minusref") {
      const file = join(work, "skills", arm.skill, arm.path);
      if ((await readOrNull(file)) === null) await fail(work, `the minusref arm finds no file skills/${arm.skill}/${arm.path}`);
      await rm(file);
    }
  } else if (arm.kind === "pinned" || arm.kind === "impeccable") {
    try {
      if (arm.kind === "pinned") copyPinned(root, arm.sha, work);
      else await copyImpeccable(work, env);
    } catch (error) {
      await fail(work, error.message);
    }
  }
  // A case that tests a missing skill, such as AC-002(f), names it in absent: no arm installs it.
  for (const name of testCase.absent ?? []) await rm(join(work, "skills", name), { recursive: true, force: true });
  if (testCase.setup) await runSetup(root, testCase, work);
  if (arm.kind === "impeccable") await linkImpeccable(work);
  const outside = await linksOutside(work);
  if (outside.length) {
    await rm(work, { recursive: true, force: true });
    throw new Error(`the work folder has links that point outside it, which a sandboxed run cannot follow: ${outside.join(", ")}`);
  }
  return work;
}

// The symlinks below dir whose target is outside dir.
export async function linksOutside(dir) {
  const out = [];
  const base = await realpath(dir);
  async function walk(at) {
    for (const entry of await readdir(at, { withFileTypes: true })) {
      const path = join(at, entry.name);
      if (entry.isSymbolicLink()) {
        const target = resolve(dirname(path), await readlink(path));
        if (target !== base && !target.startsWith(base + "/")) out.push(path.slice(base.length + 1));
      } else if (entry.isDirectory() && entry.name !== ".git" && entry.name !== "node_modules") await walk(path);
    }
  }
  await walk(base);
  return out;
}

async function fail(work, message) {
  await rm(work, { recursive: true, force: true });
  throw new Error(message);
}

// Run the setup script of a case with bash in the work folder, for example to
// make a Git repository with a remote. The script stays in the case folder, so
// the agent never gets it. A setup that fails stops the run.
async function runSetup(root, testCase, work) {
  const script = join(root, "evals", testCase.id, testCase.setup);
  const r = spawnSync("bash", [script], { cwd: work, env: isolatedEnv(process.env, { PWD: work }), encoding: "utf8", timeout: TEST_TIMEOUT_MS });
  if (r.error || r.status !== 0) {
    await rm(work, { recursive: true, force: true });
    throw new Error(`the setup of ${testCase.id} failed: ${r.error?.message ?? r.stderr}`);
  }
}

// Read the last ```json block as an object, or null.
export function lastJson(text) {
  const blocks = typeof text === "string" ? [...text.matchAll(/```json\s*\n([\s\S]*?)\n```/g)] : [];
  if (blocks.length === 0) return null;
  try {
    const data = JSON.parse(blocks.at(-1)[1]);
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

const MAX_OUTPUT_BYTES = 1024 * 1024;

// Run a command in cwd. Return the exit code, or null for a timeout, a spawn
// error, a signal or more than 1 MiB of output, as spawnSync does. "node" is
// this node. The command gets no token and no repository path. It runs async,
// so that other gradings can run at the same time.
function runCommand(cwd, argv, timeoutMs) {
  const env = isolatedEnv(process.env, { PWD: cwd, GH_CONFIG_DIR: join(dirname(cwd), "gh-config"), PYTHONDONTWRITEBYTECODE: "1" });
  delete env.NODE_TEST_CONTEXT;
  // Node copies NODE_V8_COVERAGE to a child that has no such key. An empty value
  // stops it: coverage makes a slow check, such as perf-1, many times slower.
  env.NODE_V8_COVERAGE = "";
  const [bin, ...args] = argv;
  return new Promise((done) => {
    let failed = false;
    let output = 0;
    let child;
    try {
      child = spawn(bin === "node" ? process.execPath : bin, args, { cwd, env, stdio: ["pipe", "pipe", "pipe"] });
    } catch {
      // Some spawn errors, such as E2BIG, throw at once.
      done(null);
      return;
    }
    const stop = () => {
      failed = true;
      child.kill("SIGTERM");
    };
    // A timeout of 0 is no timeout, as in spawnSync.
    const timer = timeoutMs > 0 ? setTimeout(stop, timeoutMs) : null;
    const count = (chunk) => {
      output += chunk.length;
      if (output > MAX_OUTPUT_BYTES && !failed) stop();
    };
    child.stdout.on("data", count);
    child.stderr.on("data", count);
    child.stdin.on("error", () => {});
    child.stdin.end();
    child.on("error", () => {
      clearTimeout(timer);
      done(null);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      done(failed ? null : code);
    });
  });
}

const copyResult = (from, to) => cp(from, to, { recursive: true, filter: (src) => !/[/\\](skill|skills|\.agents|node_modules|__pycache__|\.pytest_cache)$/.test(src.slice(from.length)) });

// A glob of the scope: ** is any path, * is any part of a name.
function globRe(glob) {
  const body = glob.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "\u0000").replace(/\*/g, "[^/]*").replace(/\u0000/g, ".*");
  return new RegExp(`^${body}$`);
}

// The files that the agent added, changed or removed, and the sum of the added
// and removed lines, from git diff --numstat for each file.
async function changes(original, result, ignore = []) {
  const files = new Set([...(await listFiles(original)), ...(await listFiles(result))]);
  const changed = [];
  let lines = 0;
  let counted = 0;
  for (const file of [...files].sort()) {
    const a = await readOrNull(join(original, file));
    const b = await readOrNull(join(result, file));
    if (a === b) continue;
    changed.push(file);
    const r = spawnSync("git", ["diff", "--no-index", "--numstat", "--", a === null ? "/dev/null" : join(original, file), b === null ? "/dev/null" : join(result, file)], { encoding: "utf8" });
    for (const line of (r.stdout ?? "").split("\n")) {
      const [add, del] = line.split("\t");
      if (/^\d+$/.test(add) && /^\d+$/.test(del)) {
        lines += Number(add) + Number(del);
        if (!ignore.some((re) => re.test(file))) counted += Number(add) + Number(del);
      }
    }
  }
  return { changed, lines, counted };
}

const nonBlank = (text) => text.split("\n").filter((l) => l.trim() !== "").length;

// Match each answer field of the grade against its pattern, without case.
export function answerParts(data, fields) {
  const parts = {};
  for (const { field, matches } of fields) {
    const raw = data[field];
    const value = Array.isArray(raw) && raw.every((x) => typeof x === "string") ? raw.join("\n") : raw !== null && typeof raw === "object" ? JSON.stringify(raw) : String(raw ?? "");
    parts[`answer:${field}`] = new RegExp(matches, "i").test(value);
  }
  return parts;
}

// Grade a "checks" case. See evals/EXPERIMENTS.md for the fields.
export async function gradeChecks(root, testCase, work, answer, { timeoutMs = TEST_TIMEOUT_MS, transcript = "" } = {}) {
  const g = testCase.grade;
  const parts = {};
  const secondary = new Set();
  const metrics = {};
  const data = lastJson(answer);
  if (g.answer) {
    if (!data) return { status: "ungraded", parts: {}, metrics };
    Object.assign(parts, answerParts(data, g.answer));
  }
  const original = join(root, "evals", testCase.id, "workdir");
  if (g.unchanged) {
    let same = true;
    for (const file of g.unchanged) {
      const after = await readOrNull(join(work, file));
      if (after === null || after !== (await readOrNull(join(original, file)))) same = false;
    }
    parts.unchanged = same;
  }
  const scratch = await mkdtemp(join(tmpdir(), "dkstack-check-"));
  try {
    const result = join(scratch, "result");
    await copyResult(work, result);
    const diff = await changes(original, result, (g.scope?.ignoreLines ?? []).map(globRe));
    metrics.changedFiles = diff.changed.length;
    metrics.changedLines = diff.lines;
    if (g.scope) {
      const allow = (g.scope.allow ?? []).map(globRe);
      const inside = diff.changed.every((f) => allow.some((re) => re.test(f)));
      metrics.scopeLines = diff.counted;
      parts.scope = inside && (g.scope.maxChangedLines === undefined || diff.counted <= g.scope.maxChangedLines);
    }
    const checks = g.checks ?? [];
    for (const c of checks) if (c.primary === false) secondary.add(c.name);
    for (const c of checks.filter((x) => !x.hidden && !x.mutants)) parts[c.name] = (await runCommand(result, c.run, timeoutMs)) === 0;
    for (const c of checks.filter((x) => x.mutants)) {
      const dir = join(root, "evals", testCase.id, "hidden", c.mutants);
      const ids = (await readdir(dir)).sort();
      let killed = 0;
      for (const id of ids) {
        const copy = join(scratch, `mutant-${id}`);
        await cp(result, copy, { recursive: true });
        await cp(join(dir, id), copy, { recursive: true });
        const code = await runCommand(copy, c.run, timeoutMs);
        if (code !== 0 && code !== null) killed++;
        await rm(copy, { recursive: true, force: true });
      }
      metrics[c.name] = ids.length ? killed / ids.length : 0;
      parts[c.name] = metrics[c.name] >= (c.minKilled ?? 1);
    }
    const hidden = checks.filter((x) => x.hidden);
    if (hidden.length) {
      await cp(join(root, "evals", testCase.id, "hidden"), join(result, "hidden-grade"), { recursive: true });
      if (data) await writeFile(join(result, "hidden-grade", "answer.json"), JSON.stringify(data));
      // A hidden check can read what the agent did, for example each command that it ran.
      await writeFile(join(result, "hidden-grade", "transcript.txt"), transcript);
      for (const c of hidden) parts[c.name] = (await runCommand(result, c.run, timeoutMs)) === 0;
    }
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
  if (g.measure?.loc) {
    metrics.loc = {};
    for (const file of g.measure.loc) {
      const text = await readOrNull(join(work, file));
      metrics.loc[file] = text === null ? null : nonBlank(text);
    }
  }
  const pass = Object.entries(parts).every(([k, v]) => v || secondary.has(k));
  return { status: pass ? "pass" : "fail", parts, metrics };
}

// Each case, arm and run once, in a seeded random order (Fisher-Yates).
export function planRuns(ids, arms, runs, seed = 1) {
  const plan = [];
  for (const id of ids) for (const arm of arms) for (let run = 1; run <= runs; run++) plan.push({ id, arm, run });
  let a = seed >>> 0;
  const rand = () => {
    a = (Math.imul(a ^ (a >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    return a / 4294967296;
  };
  for (let i = plan.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [plan[i], plan[j]] = [plan[j], plan[i]];
  }
  return plan;
}

// A short hash of each file of a skill folder, so a result names the skill text that it used.
export async function hashSkill(dir) {
  const hash = createHash("sha256");
  for (const file of (await listFiles(dir)).sort()) {
    hash.update(file);
    hash.update(await readFile(join(dir, file)));
  }
  return hash.digest("hex").slice(0, 12);
}

// The same hash for a whole case folder: case.json, workdir, hidden and reference.
export const hashCase = hashSkill;

// The folders of the host where agent clients keep their skills and rules.
// The agent runs on the host, so it can read them: then an arm gets skills
// or rules that are not its own.
const HOST_DIRS = [".agents/skills", ".claude/skills", ".claude/plugins", ".claude/CLAUDE.md", ".codex", ".gemini", ".config/opencode", ".grok"];
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The inputs of the tool calls of the agent in a stream-json transcript. A
// tool result is left out: it is the output of a command, and a find listing
// can name a folder that the agent never reads. A transcript with no
// stream-json event is searched as a whole.
export function toolInputs(transcript) {
  const inputs = [];
  let events = 0;
  for (const line of transcript.split("\n")) {
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }
    events++;
    if (event?.type !== "assistant" || !Array.isArray(event.message?.content)) continue;
    for (const c of event.message.content) if (c?.type === "tool_use") inputs.push(JSON.stringify(c.input ?? {}));
  }
  return events ? inputs.join("\n") : transcript;
}

// A tool call that reads a skill or rule folder of the host. extra adds host
// paths (EVAL_HOST_PATHS). allow names skill folders of the arm itself: the
// impeccable arm links its skill from the host.
function hostLeak(transcript, { home = homedir(), extra = [], allow = [], sandboxed = false } = {}) {
  // In the sandbox, ~ is a new, empty home: only a path of the host home can leak.
  const homes = new Set([home, home.replace(/^\/var\/home\//, "/home/"), home.replace(/^\/home\//, "/var/home/"), ...(sandboxed ? [] : ["~", "$HOME", "${HOME}"])]);
  const bases = [...homes].flatMap((h) => HOST_DIRS.map((d) => `${h}/${d}`));
  for (const path of extra) bases.push(path, ...[...homes].map((h) => path.replace(/^~(?=\/|$)/, h)));
  const re = new RegExp(`(?:${bases.map(escapeRe).join("|")})(?![\\w.-])(/[\\w.-]+)?`, "g");
  const allowed = new Set(allow);
  for (const m of toolInputs(transcript).matchAll(re)) {
    if (!(m[1] && allowed.has(m[1].slice(1)))) return true;
  }
  return false;
}

// true when a transcript shows that the agent reached the repository, the
// grading files, or the skills and rules of the host. The temp folder holds
// none of them, so such a run is not valid.
export function findLeak(transcript, root, host = {}) {
  return transcript.includes(root) || /hidden-grade|evals\/[\w-]+\/(hidden|reference)\b/.test(transcript) || hostLeak(transcript, host);
}

// The host options of findLeak for an arm.
export function leakOptions(arm, env = process.env, { sandboxed = false } = {}) {
  return { sandboxed, home: env.HOME || homedir(), extra: (env.EVAL_HOST_PATHS ?? "").split(":").filter(Boolean), allow: arm.kind === "impeccable" ? ["impeccable"] : [] };
}

// git diff --no-index writes each absolute path without its first slash
// after a/ or b/, so remove each folder with its slash: a/<file> b/<file>.
function diffOf(original, result) {
  const r = spawnSync("git", ["diff", "--no-index", "--no-color", "--", original, result], { encoding: "utf8" });
  const strip = (text, dir) => text.split(`${dir.replace(/^\//, "")}/`).join("").split(dir).join("");
  return strip(strip(r.stdout ?? "", original), result);
}

// The state of a tool of an arm is not part of the result of a run.
const TOOL_STATE = [".impeccable", ".agents"];

async function grade(root, testCase, work, answer, transcript) {
  const type = testCase.grade.type;
  if (type === "checks") return gradeChecks(root, testCase, work, answer, { transcript });
  if (type === "build") return gradeBuild(root, testCase, work);
  if (type === "files") return gradeFiles(root, testCase, work);
  if (type === "route") return gradeRoute(answer, testCase.grade);
  return gradeReview(answer, testCase.grade);
}

// The environment of the agent in an arm. A case with browser: true puts the
// screenshot command first on the PATH. The tool folder is outside the
// repository and the work folder.
async function armEnv(testCase, arm, base) {
  const env = { ...base, ...(arm.env ?? {}) };
  if (!testCase.browser) return { env, tools: null };
  const tools = await mkdtemp(join(tmpdir(), "eval-tools-"));
  await installScreenshotTool(tools);
  env.PATH = [tools, env.PATH].filter(Boolean).join(":");
  return { env, tools };
}

// A design run with no token usage runs again, up to 2 times (R-021). The
// cost of a discarded attempt still counts toward the cost limit.
const USAGE_RERUNS = 2;
const LEAK_RERUNS = 2;
export function armFile(name) {
  return name.replace(/[:/]/g, "-");
}

async function runOne(root, testCase, arm, n, options, outDir) {
  const baseEnv = options.env ?? process.env;
  const design = testCase.kind === "design";
  let rerunCostUsd = 0;
  let usageReruns = 0;
  let leakReruns = 0;
  for (;;) {
    const work = await prepareArm(root, testCase, arm, { env: baseEnv });
    let box = null;
    let tools = null;
    try {
      const snapshot = design ? await snapshotGit(work) : null;
      // A sandboxed run gets its own folder with a home, a copy of the login
      // file and a temp folder. It is removed below, also after a failure.
      box = options.sandbox === "bwrap" ? await mkdtemp(join(tmpdir(), "eval-run-")) : null;
      const home = box ? await makeHome(baseEnv.HOME || homedir(), box, options.redact) : null;
      const plan = home ? sandboxPlan({ testCase, env: baseEnv, home }) : null;
      if (plan) await mkdir(plan.env.TMPDIR);
      const prepared = await armEnv(testCase, arm, plan ? { ...baseEnv, ...plan.env } : baseEnv);
      const env = prepared.env;
      tools = prepared.tools;
      const sandbox = plan ? { bwrap: options.bwrap, tmp: box, tmpDir: plan.env.TMPDIR, hide: plan.hide, readOnly: [...plan.readOnly, ...(tools ? [tools] : [])] } : undefined;
      const runner = home ? guardedRunner(options, baseEnv, home) : options.runner;
      const driver = arm.kind === "impeccable" && testCase.turns?.length ? pageDriver(work) : null;
      const agent = redactAgent(options.redact, await runConversation({ ...options, runner, sandbox, env, workdir: work, prompt: armPrompt(testCase, arm), tools: testCase.tools ?? [], turns: testCase.turns ?? [], driver }));
      // Also a failed run: its tokens count, so its usage must be recorded.
      if (design && !agent.notRun && !agent.tokens && usageReruns < USAGE_RERUNS) {
        usageReruns++;
        rerunCostUsd += agent.costUsd ?? 0;
        continue;
      }
      // A design run that reached the repository or the grading files is discarded and runs again (R-021).
      if (design && agent.ok && findLeak(String(agent.transcript ?? ""), root, leakOptions(arm, baseEnv, { sandboxed: Boolean(home) })) && leakReruns < LEAK_RERUNS) {
        leakReruns++;
        rerunCostUsd += agent.costUsd ?? 0;
        continue;
      }
      const base = { run: n, sandbox: options.sandbox, model: agent.model ?? null, costUsd: agent.costUsd ?? null, durationMs: agent.durationMs ?? null, numTurns: agent.numTurns ?? null, tokens: agent.tokens ?? null };
      if (design) Object.assign(base, { usageReruns, leakReruns, rerunCostUsd, channels: agent.channels ?? [] });
      const dir = join(outDir, testCase.id);
      await mkdir(dir, { recursive: true });
      const stem = join(dir, `${armFile(arm.name)}-${n}`);
      await writeFile(`${stem}.transcript.txt`, agent.ok ? String(agent.transcript ?? "") : `ERROR: ${agent.error}\n`);
      if (!agent.ok) return { ...base, status: agent.notRun ? "not run" : "error", error: agent.error };
      base.leak = findLeak(String(agent.transcript ?? ""), root, leakOptions(arm, baseEnv, { sandboxed: Boolean(home) }));
      await writeFile(`${stem}.answer.txt`, String(agent.answer ?? ""));
      const answers = agent.answers ?? [];
      if (answers.length > 1) for (const [i, a] of answers.entries()) await writeFile(`${stem}.answer-${i + 1}.txt`, String(a ?? ""));
      const clean = join(dirname(work), `${work.split(/[/\\]/).at(-1)}-clean`);
      await copyResult(work, clean);
      const original = join(root, "evals", testCase.id, "workdir");
      // Tool state that the fixture already has stays, so the diff shows no false deletion.
      for (const dir of TOOL_STATE) if (!existsSync(join(original, dir))) await rm(join(clean, dir), { recursive: true, force: true });
      await writeFile(`${stem}.diff`, redactText(options.redact, diffOf(original, clean)));
      await rm(clean, { recursive: true, force: true });
      if (design) return { ...base, ...(await gradeDesign(root, testCase, work, agent, { snapshot, outDir: stem, judge: options.gradeJudge ?? null, env: baseEnv, tmp: plan?.env.TMPDIR ?? null, runDir: box, redact: options.redact })) };
      return { ...base, ...(await grade(root, testCase, work, agent.answer, String(agent.transcript ?? ""))) };
    } finally {
      // Each removal runs, also when another one fails: the run folder holds a login copy.
      const removed = await Promise.allSettled([box, tools, work].filter(Boolean).map((dir) => rm(dir, { recursive: true, force: true })));
      const failed = removed.find((r) => r.status === "rejected");
      if (failed) throw failed.reason;
    }
  }
}

// The text of an agent run with each login secret replaced, before the
// harness saves it, grades it or sends it to a judge.
const redactText = (redact, text) => (redact ? redact.apply(text) : text);
function redactAgent(redact, agent) {
  if (!redact) return agent;
  const out = { ...agent };
  for (const key of ["answer", "transcript", "error", "questionTurn"]) if (typeof out[key] === "string") out[key] = redact.apply(out[key]);
  if (Array.isArray(out.answers)) out.answers = out.answers.map((a) => (typeof a === "string" ? redact.apply(a) : a));
  return out;
}

// Before each sandboxed call, the host login must outlive the call by 15
// minutes, so the copy in the sandbox never refreshes it (see loginGuard).
// The refresh runs on the host, outside the sandbox. Then the fresh login
// file goes to the home of the run.
const LOGIN_MARGIN_MS = 15 * 60_000;
function guardedRunner(options, baseEnv, home) {
  const hostHome = baseEnv.HOME || homedir();
  const refresh = () =>
    new Promise((done) => {
      const bin = baseEnv.EVAL_CLAUDE_BIN ?? "claude";
      execFile(bin, ["-p", "ok", "--model", "claude-haiku-5-5", "--no-session-persistence"], { cwd: tmpdir(), env: isolatedEnv(baseEnv), timeout: 120_000 }, () => done());
    });
  return async (call) => {
    const step = await loginStep({
      guard: () => loginGuard({ needMs: (call.timeoutMs ?? RUN_TIMEOUT_MS) + LOGIN_MARGIN_MS, readExpiry: () => readExpiry(hostHome), refresh, ...(options.loginWait ?? {}) }),
      copy: () => copyLogin(hostHome, home, options.redact),
    });
    if (!step.ok) return step;
    return options.runner(call);
  };
}

// The rule files that an agent client loads from the folders above its work
// folder, such as CLAUDE.md, AGENTS.md or .claude/CLAUDE.md. A work folder in
// the home folder gets the user rules of the host this way, in every arm.
const RULE_FILES = ["CLAUDE.md", "CLAUDE.local.md", "AGENTS.md", ".claude/CLAUDE.md"];
export async function ancestorRules(dir) {
  const found = [];
  for (let at = resolve(dir); ; at = dirname(at)) {
    for (const f of RULE_FILES) if (existsSync(join(at, f))) found.push(join(at, f));
    if (dirname(at) === at) return found;
  }
}

// A route case tests where a request goes, not how well an arm does the work.
// It stays graded, but the statistics leave it out of the arm comparison.
// A case can also opt out with "compare": false.
export function comparedCase(tc) {
  return tc.compare !== false && tc.grade?.type !== "route";
}

export async function runExperiment({ root, cases, arms = ["none", "skill"], runs = 1, jobs = 1, seed = 1, maxTotalUsd = null, label = "experiment", save = false, runner = runAgent, commit = null, dirty = null, client = "claude", clientVersion = null, model = null, date = new Date().toISOString().slice(0, 10), sandbox = null, ...options }) {
  const parsed = arms.map(parseArm);
  // Real claude runs go into the bwrap sandbox when the host has bwrap. --no-sandbox turns it off.
  const bwrap = findBwrap(options.env ?? process.env);
  sandbox ??= client === "claude" && runner === runAgent && bwrap ? "bwrap" : "none";
  // The secrets of each login copy, redacted in each file that the experiment saves.
  const redact = makeRedactor();
  if (sandbox === "bwrap" && !bwrap) throw new Error("the bwrap sandbox needs bwrap: install it, set EVAL_BWRAP_BIN or use --no-sandbox");
  if (client === "claude" && runner === runAgent) {
    const rules = await ancestorRules(tmpdir());
    if (rules.length) throw new Error(`the temp folder ${tmpdir()} is below ${rules.join(", ")}: the agent would load these rules in each arm. Set TMPDIR to a folder with no rule file above it.`);
  }
  const testCases = {};
  for (const id of cases) testCases[id] = await loadCase(root, id);
  const outDir = join(root, "dist", "evals", label);
  await mkdir(outDir, { recursive: true });
  const plan = planRuns(cases, parsed.map((a) => a.name), runs, seed);
  const results = {};
  let spent = 0;
  let next = 0;
  const worker = async () => {
    while (next < plan.length) {
      const task = plan[next++];
      const arm = parsed.find((a) => a.name === task.arm);
      let r;
      if (maxTotalUsd !== null && spent >= maxTotalUsd) r = { run: task.run, status: "not run", error: "the cost limit of the experiment was reached" };
      else {
        r = await runOne(root, testCases[task.id], arm, task.run, { ...options, client, model, runner, sandbox, bwrap, redact }, outDir);
        spent += (r.costUsd ?? 0) + (r.rerunCostUsd ?? 0);
      }
      ((results[task.id] ??= {})[task.arm] ??= []).push(r);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, jobs) }, worker));
  const exp = { label, commit, dirty, client, clientVersion, model, date, seed, sandbox, arms: parsed.map((a) => a.name), totalCostUsd: spent, cases: {} };
  for (const id of cases) {
    const tc = testCases[id];
    const armResults = {};
    for (const a of exp.arms) {
      const list = (results[id]?.[a] ?? []).sort((x, y) => x.run - y.run);
      armResults[a] = { totals: summarize(list), runs: list };
    }
    exp.cases[id] = {
      ...(tc.skills ? { skills: tc.skills } : { skill: tc.skill }),
      category: tc.category ?? null,
      kind: tc.kind ?? null,
      rubric: tc.grade?.rubric ?? [],
      source: tc.source ?? null,
      surface: tc.surface ?? null,
      platform: tc.platform ?? null,
      compare: comparedCase(tc),
      split: tc.split ?? "dev",
      skillHash: tc.skill ? await hashSkill(join(root, "skills", tc.skill)) : null,
      arms: armResults,
    };
  }
  // A grade part or an error can quote the agent: no login secret is saved or returned.
  const safe = JSON.parse(redact.apply(JSON.stringify(exp)));
  await writeFile(join(outDir, "experiment.json"), JSON.stringify(safe, null, 2) + "\n");
  if (save) {
    await mkdir(join(root, "evals", "experiments"), { recursive: true });
    await writeFile(join(root, "evals", "experiments", `${label}.json`), JSON.stringify(publicRecord(safe), null, 2) + "\n");
  }
  return safe;
}

// The record that goes into the repository holds numbers, booleans and short
// labels only. Any other text, such as a question of the agent or a path, can
// show the content of a holdout case, so it is left out. A label is one word of
// letters, digits and . : @ + _ -, as a status, an arm, a part or a model name.
const LABEL = /^[\w.:@+-]{1,64}$/;
const TOP_TEXT = new Set(["label", "commit", "client", "clientVersion", "model", "date", "sandbox"]);
// Under metrics and under these keys, every string is text of the agent or a
// judge, or a file name: all of it is left out, at any depth. An object key
// that looks like a file name or a sentence is left out too. Numbers and booleans stay.
const FREE_TEXT = new Set(["metrics", "text", "question", "prompt", "answer", "error", "evidence", "steer", "fix", "impact", "element", "message", "projectFiles", "artifactsInRepo", "artifacts", "files", "existing", "redactedArtifacts", "redacted", "gitChanged", "changedFiles"]);
// Every key under loc is a file name, also one with no extension.
const omitDeep = (v, parent = "") => {
  if (typeof v === "string") return "[omitted]";
  if (Array.isArray(v)) return v.map((x) => omitDeep(x, parent));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x], i) => [parent === "loc" || /[.\/\\\s]/.test(k) ? `[omitted-${i}]` : k, omitDeep(x, k)]));
  return v;
};
export function publicRecord(value, top = true) {
  if (Array.isArray(value)) return value.map((v) => publicRecord(v, false));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => {
        if (top && TOP_TEXT.has(k) && typeof v === "string" && v.length <= 80 && !/[/\\\r\n]/.test(v)) return [k, v];
        if (FREE_TEXT.has(k)) return [k, omitDeep(v)];
        return [k, publicRecord(v, false)];
      }),
    );
  }
  if (typeof value === "string" && !LABEL.test(value) && value !== "not run") return "[omitted]";
  return value;
}

const USAGE = `Usage: node scripts/eval-experiment.mjs [--case <id>]... [--split dev|holdout] [--kind design] [--arms none,skill,...]
  [--runs <n>] [--jobs <n>] [--seed <n>] [--max-total-usd <usd>] [--budget <usd>] [--timeout <minutes>]
  [--client claude|command] [--command <path>] [--model <id>] [--label <name>] [--root <dir>] [--save]
  [--grade-judge claude|codex|command] [--judge-model <id>] [--no-sandbox]
Arms: none, skill, core, generic, all, minus:<skill>, minusref:<skill>/<path>, pinned:<sha>, impeccable.`;

export function parseArgs(argv) {
  const opts = { cases: [], arms: ["none", "skill"], runs: 1, jobs: 1, seed: 1, client: "claude", label: "experiment", save: false, maxTotalUsd: null };
  const value = (i) => {
    if (i >= argv.length) throw new Error("missing value");
    return argv[i];
  };
  const numbers = { "--runs": "runs", "--jobs": "jobs", "--seed": "seed", "--max-total-usd": "maxTotalUsd", "--budget": "budgetUsd", "--timeout": "timeoutMs" };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--save") opts.save = true;
    else if (arg === "--no-sandbox") opts.sandbox = "none";
    else if (arg === "--case") opts.cases.push(...value(++i).split(","));
    else if (arg === "--arms") {
      opts.arms = value(++i).split(",");
      opts.arms.forEach(parseArm);
    } else if (numbers[arg]) {
      const n = Number(value(++i));
      if (!(n > 0) || (["--runs", "--jobs", "--seed"].includes(arg) && !Number.isInteger(n))) throw new Error(`bad ${arg}`);
      opts[numbers[arg]] = arg === "--timeout" ? n * 60_000 : n;
    } else if (arg === "--grade-judge") {
      opts.gradeJudgeClient = value(++i);
      if (!["claude", "codex", "command"].includes(opts.gradeJudgeClient)) throw new Error("bad --grade-judge: claude, codex or command");
    } else if (arg === "--judge-model") opts.judgeModel = value(++i);
    else if (["--client", "--command", "--model", "--label", "--root", "--split", "--kind"].includes(arg)) opts[arg.slice(2)] = value(++i);
    else throw new Error(`unknown argument ${arg}`);
  }
  return opts;
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    return 2;
  }
  const root = resolve(opts.root ?? join(dirname(fileURLToPath(import.meta.url)), ".."));
  let cases = opts.cases.length ? opts.cases : await listCases(root);
  if (opts.split || opts.kind) {
    const keep = [];
    for (const id of cases) {
      const tc = await loadCase(root, id);
      if ((!opts.split || (tc.split ?? "dev") === opts.split) && (!opts.kind || tc.kind === opts.kind)) keep.push(id);
    }
    cases = keep;
  }
  const git = (args) => spawnSync("git", args, { cwd: root, encoding: "utf8" });
  const commit = git(["rev-parse", "HEAD"]).stdout?.trim() || null;
  const status = git(["status", "--porcelain", "--", "skills", "evals", "scripts", ":(exclude)evals/baselines", ":(exclude)evals/experiments"]);
  const dirty = status.status === 0 ? status.stdout.trim() !== "" : null;
  let clientVersion = null;
  if (opts.client === "claude") {
    const v = spawnSync(process.env.EVAL_CLAUDE_BIN ?? "claude", ["--version"], { encoding: "utf8", input: "" });
    clientVersion = v.stdout ? v.stdout.split("\n")[0].trim() : null;
  }
  // The judge of the defects and questions parts of a design grade. Without it, those parts are NOT RUN.
  const { gradeJudgeClient, judgeModel, ...rest } = opts;
  const gradeJudgeFn = gradeJudgeClient ? gradeJudge({ client: gradeJudgeClient, model: judgeModel, command: opts.command }) : null;
  const exp = await runExperiment({ ...rest, root, cases, commit, dirty, clientVersion, gradeJudge: gradeJudgeFn });
  let allPass = true;
  for (const [id, c] of Object.entries(exp.cases)) {
    for (const [arm, { totals: t }] of Object.entries(c.arms)) {
      console.log(`${id} ${arm}: ${t.pass}/${t.runs} pass, ${t.fail} fail, ${t.ungraded} ungraded, ${t.error} error, ${t.notRun} not run`);
      if (t.pass !== t.runs) allPass = false;
    }
  }
  const reportFile = join(root, "dist", "evals", opts.label, "report.md");
  await writeFile(reportFile, report(exp) + "\n");
  console.log(`Total cost: ${exp.totalCostUsd.toFixed(2)} USD. Report: ${reportFile}`);
  return allPass ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}

