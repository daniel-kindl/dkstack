#!/usr/bin/env node
// Blind rubric judges for the design cases (R-021). A packet holds the task,
// the answer, the diff and the screenshots of one run under a random id. The
// key from id to case, arm and run stays outside the packet folder. A judge
// scores each rubric item of the case from 1 to 5. Two judges from different
// providers score each run: claude reads the PNG files with its Read tool,
// codex exec gets them as images. This module also has the judge of the
// defects and questions grade parts, and the calibration of two judges.
// See evals/DESIGN.md. The judge clients are paid agent clients.
//
//   node scripts/eval-design-judge.mjs packets <dist/evals/label> [--seed <n>] [--root <dir>]
//   node scripts/eval-design-judge.mjs judge <packets> --name <judge> [--client claude|codex|command] [--command <path>] [--model <id>]
//   node scripts/eval-design-judge.mjs unblind <key.json> <scores.json>... --out <judgments.json>
//   node scripts/eval-design-judge.mjs calibrate <judgments.json> --a <judge> --b <judge>
//   node scripts/eval-design-judge.mjs ranking <dist/evals/label> [--arms a,b,...] [--seed <n>] [--root <dir>] [--min-rendered 2]

import { spawnSync } from "node:child_process";
import { chmod, cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { runAgent } from "./eval.mjs";
import { armFile, lastJson } from "./eval-experiment.mjs";
import { rng } from "./eval-stats.mjs";

export const RUBRIC = {
  hierarchy: "the most important content and action are clear first",
  consistency: "spacing, type, color and shape follow one system",
  fit: "the result fits the brief, the users and the platform",
  states: "loading, empty, error, disabled and focus states are present where they apply",
  accessibility: "contrast, labels, focus, target size and reduced motion",
  distinct: "the result does not look like a generic template",
  alternatives: "the alternatives differ in structure, hierarchy or visual language",
};

// Words that can show the arm of a run. The style of an answer can still show it.
const REDACT = /\bdk(-[a-z]+)?\b|\bskills?\b\/?|SKILL\.md|\bdkstack\b|\.?\bimpeccable\b/gi;
const redact = (text) => text.replace(REDACT, "[redacted]");
// The tool state of an arm is not part of the result: leave out its files.
const TOOL_STATE = /^diff --git a\/(\.impeccable|\.agents|skills?)\//;
const withoutToolState = (diff) => diff.split(/^(?=diff --git )/m).filter((chunk) => !TOOL_STATE.test(chunk)).join("");
const readText = (path) => readFile(path, "utf8").catch(() => "");

// The rubric items of a case. A case with no rubric gets no blind score.
const caseItems = (testCase) => (testCase.grade?.rubric ?? []).filter((item) => item in RUBRIC);

// Write one folder for each judged run of the experiment in dir. A run that
// did not run, failed with an error or leaked is not judged: the statistics
// give an error run the score 1 and discard a leak run.
export async function makePackets(root, dir, { seed = 1, out = join(dir, "judge-packets") } = {}) {
  const exp = JSON.parse(await readFile(join(dir, "experiment.json"), "utf8"));
  const rand = rng(seed);
  const key = {};
  await rm(out, { recursive: true, force: true });
  for (const id of Object.keys(exp.cases).sort()) {
    const testCase = JSON.parse(await readFile(join(root, "evals", id, "case.json"), "utf8"));
    const items = caseItems(testCase);
    if (items.length === 0) continue;
    for (const arm of Object.keys(exp.cases[id].arms).sort()) {
      for (const run of exp.cases[id].arms[arm].runs) {
        // Only a passed run is judged: the statistics give a failed run the score 1.
        if (run.leak || run.status !== "pass") continue;
        let rid;
        do rid = Math.floor(rand() * 2 ** 32).toString(16).padStart(8, "0");
        while (key[rid]);
        key[rid] = { case: id, arm, run: run.run };
        const stem = join(dir, id, `${armFile(arm)}-${run.run}`);
        const to = join(out, rid);
        await mkdir(join(to, "screenshots"), { recursive: true });
        const turns = (testCase.turns ?? []).map((t, i) => `${i + 1}. ${typeof t === "string" ? t : t.text}`);
        const task = ["# Task", "", testCase.prompt, "", ...(turns.length ? ["## Replies of the user", "", ...turns, ""] : []), "## Rubric items", "", ...items.map((i) => `- ${i}: ${RUBRIC[i]}`), ""];
        await writeFile(join(to, "task.md"), redact(task.join("\n")));
        await writeFile(join(to, "answer.md"), redact(await readText(`${stem}.answer.txt`)));
        await writeFile(join(to, "diff.txt"), redact(withoutToolState(await readText(`${stem}.diff`))));
        // A screenshot keeps only its artifact number, width and mode, so no file name shows the arm.
        const shots = await readdir(join(stem, "screenshots")).catch(() => []);
        for (const name of shots.sort()) if (neutralShot(name)) await cp(join(stem, "screenshots", name), join(to, "screenshots", neutralShot(name)));
      }
    }
  }
  await writeFile(`${out}.key.json`, JSON.stringify(key, null, 2) + "\n");
  return { out, key };
}

// A screenshot keeps only its artifact or page number, width and mode.
const neutralShot = (name) => {
  const m = /^(\d+|w\d+)-.*-(\d+(?:-dark)?)\.png$/.exec(name);
  return m ? `s${m[1]}-${m[2]}.png` : null;
};

// The blind ranking sheet of the owner (R-021 scoring 4, AC-021 (e)): for each
// visual holdout case where at least minRendered arms have a run with
// screenshots, one folder for each arm under a random letter. Each case has a
// neutral name, such as case-01. ranks.json is the template that the owner
// fills, 1 is the best. The key from name and letter to case and arm is kept apart.
export async function makeRanking(root, dir, { seed = 1, arms = null, out = join(dir, "owner-ranking"), min = 10, minRendered = 2 } = {}) {
  const exp = JSON.parse(await readFile(join(dir, "experiment.json"), "utf8"));
  const list = arms ?? exp.arms;
  const rand = rng(seed);
  const key = {};
  const ranks = {};
  const sheet = ["# Blind ranking", "", "For each case, look at the screenshots of each letter. Give each letter a rank in ranks.json: 1 is the best. Equal ranks are allowed. A letter with no rendered artifact made no file that the harness could render.", ""];
  await rm(out, { recursive: true, force: true });
  for (const id of Object.keys(exp.cases).sort()) {
    const testCase = JSON.parse(await readFile(join(root, "evals", id, "case.json"), "utf8"));
    if ((exp.cases[id].split ?? "dev") !== "holdout" || !testCase.visual) continue;
    const chosen = {};
    const graded = new Set();
    for (const arm of list) {
      for (const run of [...(exp.cases[id].arms?.[arm]?.runs ?? [])].sort((a, b) => a.run - b.run)) {
        if (run.leak || run.status === "not run" || run.status === "error" || run.status === "ungraded") continue;
        graded.add(arm);
        const shots = (await readdir(join(dir, id, `${armFile(arm)}-${run.run}`, "screenshots")).catch(() => [])).filter(neutralShot).sort();
        if (shots.length) {
          chosen[arm] = { run: run.run, shots };
          break;
        }
      }
    }
    // An arm with no screenshot made no artifact that the harness could render.
    // The owner still ranks it, so a missing result counts. A case with no screenshot in any arm is left out.
    // An arm with no graded run failed to run: that is no result, so the case is left out.
    // A case with one rendered arm gives that arm a sure win and shows its style,
    // so by default a case needs 2 rendered arms.
    if (Object.keys(chosen).length < Math.max(1, minRendered) || graded.size !== list.length) continue;
    const order = list.map((arm) => [rand(), arm]).sort((a, b) => a[0] - b[0]).map(([, arm]) => arm);
    const ref = `case-${String(Object.keys(key).length + 1).padStart(2, "0")}`;
    key[ref] = { case: id };
    ranks[ref] = {};
    sheet.push(`## Case ${Object.keys(key).length}`, "", redact(testCase.prompt), "");
    for (const [i, arm] of order.entries()) {
      const label = String.fromCharCode(65 + i);
      key[ref][label] = arm;
      ranks[ref][label] = null;
      if (!chosen[arm]) {
        sheet.push(`- ${label}: no rendered artifact`);
        continue;
      }
      await mkdir(join(out, ref, label), { recursive: true });
      const names = [];
      for (const shot of chosen[arm].shots) {
        await cp(join(dir, id, `${armFile(arm)}-${chosen[arm].run}`, "screenshots", shot), join(out, ref, label, neutralShot(shot)));
        names.push(`${ref}/${label}/${neutralShot(shot)}`);
      }
      sheet.push(`- ${label}: ${names.join(", ")}`);
    }
    sheet.push("");
  }
  await mkdir(out, { recursive: true });
  await writeFile(join(out, "sheet.md"), sheet.join("\n"));
  await writeFile(join(out, "ranks.json"), JSON.stringify(ranks, null, 2) + "\n");
  await writeFile(`${out}.key.json`, JSON.stringify(key, null, 2) + "\n");
  const cases = Object.values(key).map((k) => k.case);
  return { out, cases, enough: cases.length >= min };
}

export function rubricPrompt(items, images) {
  return [
    "You are an independent design judge. You only read. Do not change any file.",
    "Read task.md, answer.md and diff.txt in the current folder. Then look at each screenshot:",
    ...(images.length ? images.map((p) => `- ${p}`) : ["- (no screenshots)"]),
    "Score each rubric item of task.md from 1 (poor) to 5 (excellent), from what the screenshots and the files show. Ignore the length and the tone of the answer.",
    `End with one fenced json block: {"scores": {${items.map((i) => `"${i}": <1 to 5>`).join(", ")}}}`,
  ].join("\n\n");
}

export function parseJudgment(text, items) {
  const raw = lastJson(text)?.scores;
  if (!raw || typeof raw !== "object") return null;
  const scores = {};
  for (const item of items) {
    const v = Number(raw[item]);
    if (!Number.isInteger(v) || v < 1 || v > 5) return null;
    scores[item] = v;
  }
  return { scores };
}

// Run codex exec with the prompt on stdin. --image takes several values, so
// each image goes as --image=<file>, and no prompt argument follows it.
export async function runCodex({ workdir, prompt, images = [], model, env = process.env, timeoutMs = 20 * 60_000 }) {
  const tmp = await mkdtemp(join(tmpdir(), "eval-codex-"));
  try {
    const last = join(tmp, "last.txt");
    const args = ["exec", "--json", "--ephemeral", "--skip-git-repo-check", "--sandbox", "read-only", "-C", workdir, "-o", last];
    if (model) args.push("-m", model);
    for (const image of images) args.push(`--image=${image}`);
    const r = spawnSync(env.EVAL_CODEX_BIN ?? "codex", args, { cwd: workdir, env, input: prompt, encoding: "utf8", timeout: timeoutMs });
    if (r.error) return { ok: false, notRun: true, error: `codex did not run: ${r.error.message}` };
    if (r.status !== 0) return { ok: false, error: `codex stopped with exit code ${r.status}` };
    let tokens = null;
    for (const line of r.stdout.split("\n")) {
      try {
        const u = JSON.parse(line)?.usage;
        if (u) tokens = { input: (u.input_tokens ?? 0) - (u.cached_input_tokens ?? 0), output: u.output_tokens ?? 0, cacheRead: u.cached_input_tokens ?? 0, cacheCreate: 0 };
      } catch {
        // A line that is not JSON is not an event.
      }
    }
    return { ok: true, answer: await readText(last), model: model ?? null, costUsd: null, tokens, transcript: r.stdout };
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

const clientRunner = (client) => (client === "codex" ? runCodex : runAgent);

// Score each packet. The judge gets a read-only copy of one packet in a new
// temp folder, so it cannot reach the other packets, the key or the runs.
// The scores go next to the packet folder.
export async function judgePackets(dir, { name, client = "claude", runner = clientRunner(client), ...options }) {
  const scores = {};
  for (const rid of (await readdir(dir)).sort()) {
    const tmp = await mkdtemp(join(tmpdir(), "eval-judge-"));
    try {
      const packet = join(tmp, "packet");
      await cp(join(dir, rid), packet, { recursive: true });
      const shots = (await readdir(join(packet, "screenshots")).catch(() => [])).sort().map((f) => `screenshots/${f}`);
      const task = await readText(join(packet, "task.md"));
      const section = task.split(/^## Rubric items$/m)[1] ?? "";
      const items = [...section.matchAll(/^- (\w+): /gm)].map((m) => m[1]).filter((i) => i in RUBRIC);
      for (const f of ["task.md", "answer.md", "diff.txt", ...shots]) await chmod(join(packet, f), 0o444);
      const agent = await runner({ ...options, client, workdir: packet, prompt: rubricPrompt(items, shots), tools: ["Read"], images: shots.map((s) => join(packet, s)) });
      const judged = agent.ok ? parseJudgment(agent.answer, items) : null;
      if (judged) scores[rid] = judged;
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }
  }
  await writeFile(`${dir}.scores-${name}.json`, JSON.stringify(scores, null, 2) + "\n");
  return scores;
}

// Turn the scores of each judge into one judgment for each run and judge.
export function unblindDesign(key, byJudge) {
  const out = [];
  for (const [judge, scores] of Object.entries(byJudge)) {
    for (const [rid, s] of Object.entries(scores)) {
      if (!key[rid]) throw new Error(`unknown packet ${rid}`);
      out.push({ case: key[rid].case, arm: key[rid].arm, run: key[rid].run, judge, scores: s.scores });
    }
  }
  return out;
}

function ranks(xs) {
  const order = xs.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]);
  const r = new Array(xs.length);
  for (let i = 0; i < order.length; ) {
    let j = i;
    while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++;
    for (let k = i; k <= j; k++) r[order[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
}

// The Spearman rank correlation with average ranks for ties. null when it is not defined.
export function spearman(xs, ys) {
  if (xs.length < 2) return null;
  const [a, b] = [ranks(xs), ranks(ys)];
  const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
  const [ma, mb] = [mean(a), mean(b)];
  let cov = 0;
  let va = 0;
  let vb = 0;
  for (let i = 0; i < a.length; i++) {
    cov += (a[i] - ma) * (b[i] - mb);
    va += (a[i] - ma) ** 2;
    vb += (b[i] - mb) ** 2;
  }
  return va && vb ? cov / Math.sqrt(va * vb) : null;
}

// The mean score of each case and arm for one judge: over runs and items.
function unitScores(judgments, judge) {
  const sums = {};
  for (const j of judgments.filter((x) => x.judge === judge)) {
    const v = Object.values(j.scores);
    const unit = (sums[`${j.case}/${j.arm}`] ??= []);
    unit.push(v.reduce((s, x) => s + x, 0) / v.length);
  }
  return Object.fromEntries(Object.entries(sums).map(([k, v]) => [k, v.reduce((s, x) => s + x, 0) / v.length]));
}

// The provider of a judge is its name before "-", "#" or ":": claude and claude-2 are one provider.
const provider = (judge) => judge.split(/[-#:]/)[0];

// Compare two judges, or one judge twice (A/A), on the same development runs.
// Two providers pass on the Spearman agreement (at least 0.5). One provider
// is an A/A check: it passes on the mean absolute difference (under 0.2).
// Identical A/A scores pass, also when the Spearman value is not defined.
export function calibrate(judgments, a, b) {
  const sa = unitScores(judgments, a);
  const sb = unitScores(judgments, b);
  const units = Object.keys(sa).filter((k) => k in sb).sort();
  const rho = spearman(units.map((k) => sa[k]), units.map((k) => sb[k]));
  const meanAbsDiff = units.length ? units.reduce((s, k) => s + Math.abs(sa[k] - sb[k]), 0) / units.length : null;
  const spearmanPass = rho !== null && rho >= 0.5;
  const aaPass = meanAbsDiff !== null && meanAbsDiff < 0.2;
  const aa = provider(a) === provider(b);
  return { cases: units.length, spearman: rho, meanAbsDiff, spearmanPass, aaPass, aa, pass: aa ? aaPass : spearmanPass };
}

function gradePrompt(request) {
  if (request.kind === "defects") {
    return [
      "You are an independent grader. You only read. Do not use tools.",
      `The task: ${request.testCase.prompt}`,
      "The seeded defects of the fixture:",
      JSON.stringify(request.defects, null, 2),
      "The findings of the report:",
      JSON.stringify(request.findings, null, 2),
      "The source files of the fixture, as the agent got them:",
      ...(request.fixture ?? []).map((f) => `--- ${f.path}\n${f.text}`),
      "A finding matches a seeded defect when it names the same element and the same kind of defect. Several findings on one defect count once. A finding that matches no seeded defect and is not a real objective defect is a false positive.",
      // D-022: in AC-015 cases, a minor finding is not a false positive.
      ...(request.ignoreP3 ? ["A P3 finding is never a false positive."] : []),
      'End with one fenced json block: {"matched": ["<seeded id>"], "falsePositives": <count>}',
    ].join("\n\n");
  }
  return [
    "You are an independent grader. You only read. Do not use tools.",
    `The task: ${request.testCase.prompt}`,
    "The project files, as the agent got them:",
    ...(request.fixture ?? []).map((f) => `--- ${f.path}\n${f.text}`),
    "The first answer of the agent:",
    request.answer,
    [
      "List each question that the answer asks the user. Give each question three classes:",
      "- needed: the task cannot be done well without the answer, and neither the task text nor the project files answer it.",
      "- discovery: the question asks about the purpose, the users, the primary tasks, the constraints, the existing context, the desired experience or the visual direction of the design. This is true also when the answer shows work. These are not discovery questions: a request to approve or choose among work that the answer shows, a question about a content fact such as a price, a name or a feature list, and an offer of a next step.",
      "- answered: the task text or the project files already answer the question.",
    ].join("\n"),
    'End with one fenced json block: {"questions": [{"text": "<question>", "needed": <true or false>, "discovery": <true or false>, "answered": <true or false>}]}',
  ].join("\n\n");
}

// The judge of the defects and questions grade parts, for scripts/eval-experiment.mjs.
export function gradeJudge({ client = "claude", runner = clientRunner(client), ...options } = {}) {
  const once = async (request) => {
    const dir = await mkdtemp(join(tmpdir(), "eval-grade-judge-"));
    try {
      const agent = await runner({ ...options, client, workdir: dir, prompt: gradePrompt(request), tools: [] });
      const data = agent.ok ? lastJson(agent.answer) : null;
      if (request.kind === "defects") {
        const ok = data && Array.isArray(data.matched) && data.matched.every((id) => typeof id === "string") && Number.isInteger(data.falsePositives) && data.falsePositives >= 0;
        return ok ? { matched: data.matched, falsePositives: data.falsePositives } : null;
      }
      // A missing class would turn into a false pass or fail, so each one must be there.
      const classified = (q) => q && typeof q === "object" && ["needed", "discovery", "answered"].every((k) => typeof q[k] === "boolean");
      return data && Array.isArray(data.questions) && data.questions.every(classified) ? { questions: data.questions } : null;
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  };
  // A client error or a reply that is not valid is no judgment. Ask once more,
  // so that one failed call does not make the run ungraded.
  return async (request) => (await once(request)) ?? (await once(request));
}

const USAGE = `Usage:
  node scripts/eval-design-judge.mjs packets <dist/evals/label> [--seed <n>] [--root <dir>]
  node scripts/eval-design-judge.mjs judge <packets> --name <judge> [--client claude|codex|command] [--command <path>] [--model <id>]
  node scripts/eval-design-judge.mjs unblind <key.json> <scores.json>... --out <judgments.json>
  node scripts/eval-design-judge.mjs calibrate <judgments.json> --a <judge> --b <judge>
  node scripts/eval-design-judge.mjs ranking <dist/evals/label> [--arms a,b,...] [--seed <n>] [--root <dir>] [--min-rendered 2]`;

async function main(argv) {
  const [command, ...args] = argv;
  const opts = {};
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const name = { "--seed": "seed", "--root": "root", "--name": "name", "--client": "client", "--command": "command", "--model": "model", "--out": "out", "--a": "a", "--b": "b", "--arms": "arms", "--min-rendered": "minRendered" }[args[i]];
    if (name) {
      if (i + 1 >= args.length) return usage(`missing value for ${args[i]}`);
      opts[name] = args[++i];
    } else if (args[i].startsWith("--")) return usage(`unknown argument ${args[i]}`);
    else rest.push(args[i]);
  }
  if (command === "packets" && rest.length === 1) {
    const root = resolve(opts.root ?? join(import.meta.dirname, ".."));
    const { out, key } = await makePackets(root, resolve(rest[0]), { seed: Number(opts.seed ?? 1) });
    console.log(`${Object.keys(key).length} packet(s) in ${out}. Keep ${out}.key.json from the judges.`);
    return 0;
  }
  if (command === "ranking" && rest.length === 1) {
    const root = resolve(opts.root ?? join(import.meta.dirname, ".."));
    const r = await makeRanking(root, resolve(rest[0]), { seed: Number(opts.seed ?? 1), arms: opts.arms ? opts.arms.split(",") : null, ...(opts.minRendered && { minRendered: Number(opts.minRendered) }) });
    console.log(`${r.cases.length} case(s) in ${r.out}. The owner fills ${join(r.out, "ranks.json")}. Keep ${r.out}.key.json from the owner.`);
    if (!r.enough) console.log("Fewer than 10 cases: criterion (e) is not shown.");
    return r.enough ? 0 : 1;
  }
  if (command === "judge" && rest.length === 1 && opts.name) {
    const scores = await judgePackets(resolve(rest[0]), { name: opts.name, client: opts.client ?? "claude", command: opts.command, model: opts.model });
    console.log(`${Object.keys(scores).length} packet(s) scored. Wrote ${resolve(rest[0])}.scores-${opts.name}.json.`);
    return 0;
  }
  if (command === "unblind" && rest.length >= 2 && opts.out) {
    const key = JSON.parse(await readFile(rest[0], "utf8"));
    const byJudge = {};
    for (const file of rest.slice(1)) byJudge[/\.scores-(.+)\.json$/.exec(basename(file))?.[1] ?? basename(file)] = JSON.parse(await readFile(file, "utf8"));
    const judgments = unblindDesign(key, byJudge);
    await mkdir(dirname(resolve(opts.out)), { recursive: true });
    await writeFile(opts.out, JSON.stringify(judgments, null, 2) + "\n");
    console.log(`${judgments.length} judgment(s) in ${opts.out}.`);
    return 0;
  }
  if (command === "calibrate" && rest.length === 1 && opts.a && opts.b && existsSync(rest[0])) {
    const r = calibrate(JSON.parse(await readFile(rest[0], "utf8")), opts.a, opts.b);
    const f = (x) => (x === null ? "n/a" : x.toFixed(3));
    console.log(`Units: ${r.cases}. Spearman ${f(r.spearman)} (pass at 0.5: ${r.spearmanPass}). Mean absolute difference ${f(r.meanAbsDiff)} (A/A pass under 0.2: ${r.aaPass}). ${r.aa ? "A/A check" : "Agreement check"}: ${r.pass ? "pass" : "fail"}.`);
    return r.pass ? 0 : 1;
  }
  return usage("bad command");
}

function usage(message) {
  console.error(`${message}\n${USAGE}`);
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2));
}
