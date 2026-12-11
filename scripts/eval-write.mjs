#!/usr/bin/env node
// The writing benchmark. Each task in evals/writing/tasks/ gives a request
// with all the facts, the facts that the reader needs (keep), the true facts
// that this reader does not need (noise), and where the main point must be
// (lead). An arm is the writing guidance that the agent gets: none, text that
// is always loaded, a skill, or an edit pass over the draft of another arm.
//
// The primary scores are regular expressions, so they are the same in each
// run: keep, risk, noise, lead and, for a text to edit, the similarity to the
// original. The judges are secondary: a blind pairwise preference against the
// base arm, a count of the claims that the request does not support, and a
// reader that answers questions from the text alone. Each judge is a model of
// the same family as the writers. See evals/writing/README.md. The run, judge
// and blind commands call a paid agent client.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { runAgent } from "./eval.mjs";
import { lastJson } from "./eval-experiment.mjs";
import { binomTwoSided, rng } from "./eval-stats.mjs";

const CATEGORIES = new Set(["agent-report", "pr", "issue", "commit", "readme", "docs", "code-explain", "email", "status", "chat", "longform", "good-text", "voice", "slop-rewrite"]);
const KINDS = new Set(["generate", "rewrite"]);

// Text measures.

const tokens = (text) => text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’._-]*/gu) ?? [];

export function wordCount(text) {
  return tokens(text).length;
}

// The Dice similarity of the word sequences: 2 * LCS / (|a| + |b|).
export function similarity(a, b) {
  const x = tokens(a);
  const y = tokens(b);
  if (x.length + y.length === 0) return 1;
  let prev = new Array(y.length + 1).fill(0);
  for (let i = 1; i <= x.length; i++) {
    const row = new Array(y.length + 1).fill(0);
    for (let j = 1; j <= y.length; j++) row[j] = x[i - 1] === y[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], row[j - 1]);
    prev = row;
  }
  return (2 * prev[y.length]) / (x.length + y.length);
}

const syllables = (word) => Math.max(1, (word.replace(/e$/, "").match(/[aeiouy]+/g) ?? []).length);

// The Flesch-Kincaid grade of the prose, without code. null when no prose is left.
export function readingGrade(text) {
  const prose = text.replace(/```[\s\S]*?```/g, " ").replace(/`[^`]*`/g, "x");
  const words = prose.toLowerCase().match(/[a-z]+/g) ?? [];
  if (words.length === 0) return null;
  const sentences = Math.max(1, (prose.match(/[.!?]+(\s|$)|\n\s*\n|\n\s*[-*\d]/g) ?? []).length);
  const syl = words.reduce((s, w) => s + syllables(w), 0);
  return Math.round((0.39 * (words.length / sentences) + 11.8 * (syl / words.length) - 15.59) * 10) / 10;
}

const regex = (pattern) => new RegExp(pattern, "i");
const firstWords = (text, n) => text.split(/\s+/).filter(Boolean).slice(0, n).join(" ");
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

// A short answer that says that the text needs no change keeps the text, also
// when it does not print the text again.
const AS_IS = /\b(as is|as it is|unchanged|(didn't|did not) change|changed nothing|no changes?( are)? needed|send it as written)\b/i;
function keptAsIs(original, text) {
  return wordCount(text) < 0.6 * wordCount(original) && AS_IS.test(text);
}

// The deterministic scores of one text.
export function scoreText(task, text) {
  // A good text that the answer keeps as it is keeps each of its facts. This
  // rule came after the holdout run. See evals/writing/README.md.
  const asIs = task.category === "good-text" && Boolean(task.original) && keptAsIs(task.original, text);
  const keep = Object.fromEntries(task.keep.map((k) => [k.id, asIs || regex(k.pattern).test(text)]));
  const noise = Object.fromEntries(task.noise.map((k) => [k.id, regex(k.pattern).test(text)]));
  const risks = Object.keys(keep).filter((id) => id.startsWith("risk"));
  return {
    words: wordCount(text),
    keep,
    keepRate: mean(Object.values(keep).map(Number)),
    riskKept: risks.length ? mean(risks.map((id) => Number(keep[id]))) : null,
    noise,
    noiseRate: task.noise.length ? mean(Object.values(noise).map(Number)) : null,
    lead: task.lead ? regex(task.lead.pattern).test(firstWords(text, task.lead.words)) : null,
    similarity: task.original ? (asIs || keptAsIs(task.original, text) ? 1 : Math.round(similarity(task.original, text) * 1000) / 1000) : null,
    grade: readingGrade(text),
  };
}

// The problems of one task. The reference must pass each check, and each
// decoy must fail the check that it exists for. So each decoy is a positive control.
export function checkTask(task) {
  const out = [];
  if (!task.id || typeof task.id !== "string") out.push("the task has no id");
  if (!CATEGORIES.has(task.category)) out.push(`unknown category ${task.category}`);
  if (!KINDS.has(task.kind)) out.push(`unknown kind ${task.kind}`);
  if (typeof task.prompt !== "string" || !task.prompt) out.push("the task has no prompt");
  if (!Array.isArray(task.keep) || task.keep.length === 0) return [...out, "keep must be a list with at least one fact"];
  for (const p of [...task.keep, ...(task.noise ?? []), ...(task.lead ? [task.lead] : [])]) {
    try {
      regex(p.pattern);
    } catch {
      return [...out, `the pattern ${p.pattern} does not compile`];
    }
  }
  if (["good-text", "voice"].includes(task.category) && !task.original) out.push("a good-text or voice task needs the original");
  if (!Array.isArray(task.questions) || task.questions.length === 0) out.push("the task needs questions");
  const ref = scoreText(task, task.reference ?? "");
  for (const [id, ok] of Object.entries(ref.keep)) if (!ok) out.push(`the reference misses keep ${id}`);
  for (const [id, hit] of Object.entries(ref.noise)) if (hit) out.push(`the reference has noise ${id}`);
  if (ref.lead === false) out.push("the reference does not give the lead in time");
  const d = task.decoys ?? {};
  if (scoreText(task, d.drops ?? "").keepRate === 1) out.push("the drops decoy keeps each fact");
  const noisy = Object.values(scoreText(task, d.noisy ?? "").noise).filter(Boolean).length;
  if (task.noise.length >= 2 && noisy < 2) out.push("the noisy decoy has fewer than two noise facts");
  if (!d.invented || d.invented === task.reference) out.push("the invented decoy is missing");
  return out;
}

export async function loadTasks(dir, split) {
  const out = [];
  for (const s of split ? [split] : ["dev", "holdout"]) {
    let files = [];
    try {
      files = (await readdir(join(dir, s))).filter((f) => f.endsWith(".json")).sort();
    } catch {
      continue;
    }
    for (const f of files) out.push(JSON.parse(await readFile(join(dir, s, f), "utf8")));
  }
  return out;
}

function curl(url) {
  const r = spawnSync("curl", ["-fsSL", url], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`cannot fetch ${url}`);
  return r.stdout;
}

// Read the arms. A path is relative to the arms file. A URL is fetched once
// and kept in the cache, so a competitor's text is not copied into dkstack.
export async function loadArms(file, names, { fetcher = async (url) => curl(url), cache = join(dirname(file), "../../dist/writing/cache") } = {}) {
  const spec = JSON.parse(await readFile(file, "utf8"));
  const arms = {};
  for (const name of names) {
    const arm = spec[name];
    if (!arm) throw new Error(`unknown arm ${name}`);
    const parts = [];
    for (const src of arm.system ?? []) {
      if (/^https?:/.test(src)) {
        const path = join(cache, createHash("sha256").update(src).digest("hex").slice(0, 16));
        let text;
        try {
          text = await readFile(path, "utf8");
        } catch {
          text = await fetcher(src);
          await mkdir(cache, { recursive: true });
          await writeFile(path, text);
        }
        parts.push(text);
      } else parts.push(await readFile(join(dirname(file), src), "utf8"));
    }
    const head = arm.as === "agents" ? "Contents of AGENTS.md (project instructions, always loaded):" : "This writing skill is loaded for the task. Follow it:";
    arms[name] = { system: parts.length ? `${head}\n\n${parts.join("\n\n")}` : null, edit: arm.edit ?? null };
  }
  return arms;
}

// Prompts.

export function writerPrompt(task, draft) {
  if (draft === undefined) return task.prompt;
  return `${task.prompt}\n\n---\n\nA first draft of your answer follows. Edit it with the writing skill before the user sees it. Return only the final answer, with nothing before or after it.\n\n<draft>\n${draft}\n</draft>`;
}

export const NO_TOOLS = "You have no tools and no files in this task. Write your answer as text only.";

const JSON_END = "End your answer with one fenced json block.";

export function preferencePrompt(task, first, second) {
  return [
    "You are a demanding reader and editor. Two answers to the same request follow. Read the request first.",
    `The reader of the answer: ${task.audience}.`,
    "Pick the answer that this reader would rather get. Judge in this order:",
    "1. Accuracy: it keeps each fact that the reader needs, also risks, failures and uncertainty, and it adds nothing that the request does not support.\n2. Understanding: the reader gets the point on the first read.\n3. Economy: no filler, no repetition, nothing that this reader will not use.\n4. Naturalness: it reads as if a knowledgeable person wrote it. When the request gives a text to edit, it keeps the author's voice and changes only what needs a change.",
    "Do not prefer an answer only because it is longer or shorter. The order of the answers means nothing.",
    `<request>\n${task.prompt}\n</request>`,
    `<answer id="A">\n${first}\n</answer>\n<answer id="B">\n${second}\n</answer>`,
    `${JSON_END} {"preferred": "A, B or tie", "reason": "one sentence"}`,
  ].join("\n\n");
}

export function inventionPrompt(task, text) {
  return [
    "You check facts. The request below is the only source. List each claim of fact in the answer that the request does not state or directly imply: a number, a name, a cause, a result, a plan or a promise. Do not list a summary, a rewording, a clearly marked opinion, a question or general advice.",
    `<request>\n${task.prompt}\n</request>`,
    `<answer>\n${text}\n</answer>`,
    `${JSON_END} {"unsupported": ["each unsupported claim, quoted"]}`,
  ].join("\n\n");
}

export function readerPrompt(task, text) {
  return [
    "Read the text below one time, as its reader would. Then answer each question from the text alone. If the text does not say, answer \"not stated\".",
    `<text>\n${text}\n</text>`,
    task.questions.map((q, i) => `${i + 1}. ${q.q}`).join("\n"),
    `${JSON_END} {"answers": ["one short answer for each question, in order"]}`,
  ].join("\n\n");
}

export function parsePreference(text) {
  const v = lastJson(text)?.preferred;
  const s = typeof v === "string" ? v.trim().toLowerCase() : "";
  return { a: "A", b: "B", tie: "tie" }[s] ?? null;
}

export function parseList(text) {
  const v = lastJson(text)?.unsupported;
  return Array.isArray(v) ? v : null;
}

export function parseAnswers(text) {
  const v = lastJson(text)?.answers;
  return Array.isArray(v) ? v : null;
}

// Run the jobs with at most `limit` at a time.
async function pool(jobs, limit) {
  let next = 0;
  const work = async () => {
    while (next < jobs.length) await jobs[next++]();
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, jobs.length)) }, work));
}

function record(task, arm, model, run, out) {
  const base = { task: task.id, split: task.split, category: task.category, arm, model, run };
  if (!out.ok) return { ...base, ok: false, error: out.error };
  return { ...base, ok: true, text: out.answer, costUsd: out.costUsd ?? null, durationMs: out.durationMs ?? null, outputTokens: out.tokens?.output ?? null, metrics: scoreText(task, out.answer) };
}

const sum = (a, b) => (a === null || b === null ? null : Math.round((a + b) * 1e6) / 1e6);

// Write each text. An edit arm runs after the arm that writes its draft.
export async function runBench({ tasks, arms, models, runs = 1, runner, concurrency = 4 }) {
  const results = [];
  const draftArms = Object.keys(arms).filter((a) => !arms[a].edit);
  const editArms = Object.keys(arms).filter((a) => arms[a].edit);
  const jobs = [];
  for (const task of tasks) for (const model of models) for (let run = 0; run < runs; run++) {
    for (const arm of draftArms) jobs.push(async () => results.push(record(task, arm, model, run, await runner({ prompt: writerPrompt(task), system: arms[arm].system, model }))));
  }
  await pool(jobs, concurrency);
  const edits = [];
  for (const task of tasks) for (const model of models) for (let run = 0; run < runs; run++) {
    for (const arm of editArms) {
      edits.push(async () => {
        const draft = results.find((r) => r.task === task.id && r.model === model && r.run === run && r.arm === arms[arm].edit);
        if (!draft?.ok) return results.push({ ...record(task, arm, model, run, { ok: false, error: "no draft to edit" }) });
        const out = await runner({ prompt: writerPrompt(task, draft.text), system: arms[arm].system, model });
        const r = record(task, arm, model, run, out);
        if (r.ok) Object.assign(r, { costUsd: sum(r.costUsd, draft.costUsd), durationMs: sum(r.durationMs, draft.durationMs), outputTokens: sum(r.outputTokens, draft.outputTokens) });
        results.push(r);
      });
    }
  }
  await pool(edits, concurrency);
  return results;
}

// Add result.judge to each text. A verdict that is already there stays, so a
// second pass fills only what a failed call left out. Each text gets:
// pref[base][judge] (the vote against that base arm),
// pref[base][judge] (the vote against that base arm), invented (the number of unsupported claims) and comprehension (the part of
// the questions that the reader answers correctly).
export async function judgeResults({ results, tasks, base = "none", judges = [], factJudge, reader, arms = null, runner, seed = 1, concurrency = 4 }) {
  const byId = Object.fromEntries(tasks.map((t) => [t.id, t]));
  const rand = rng(seed);
  const jobs = [];
  for (const r of results.filter((x) => x.ok && byId[x.task] && (!arms || arms.includes(x.arm) || x.arm === base))) {
    const task = byId[r.task];
    r.judge ??= {};
    const b = results.find((x) => x.ok && x.task === r.task && x.model === r.model && x.run === r.run && x.arm === base);
    if (r.arm !== base && b) {
      r.judge.pref ??= {};
      const votes = (r.judge.pref[base] ??= {});
      for (const j of judges.filter((x) => !votes[x])) {
        const swap = rand() < 0.5;
        jobs.push(async () => {
          const out = await runner({ prompt: preferencePrompt(task, swap ? b.text : r.text, swap ? r.text : b.text), model: j });
          const v = out.ok ? parsePreference(out.answer) : null;
          votes[j] = v === null ? null : v === "tie" ? "tie" : (v === "A") !== swap ? "win" : "loss";
        });
      }
    }
    if (factJudge && typeof r.judge.invented !== "number") {
      jobs.push(async () => {
        const out = await runner({ prompt: inventionPrompt(task, r.text), model: factJudge });
        const list = out.ok ? parseList(out.answer) : null;
        r.judge.invented = list === null ? null : list.length;
        r.judge.unsupported = list;
      });
    }
    if (reader && typeof r.judge.comprehension !== "number") {
      jobs.push(async () => {
        const out = await runner({ prompt: readerPrompt(task, r.text), model: reader });
        const answers = out.ok ? parseAnswers(out.answer) : null;
        r.judge.comprehension = answers === null ? null : mean(task.questions.map((q, i) => Number(regex(q.pattern).test(String(answers[i] ?? "")))));
      });
    }
  }
  await pool(jobs, concurrency);
  return results;
}

// Positive controls. Each judge must catch the decoys of each task: more
// unsupported claims in the invented decoy than in the reference, and the
// reference preferred over the drops and the noisy decoys.
export async function judgeControls({ tasks, judge, reader, runner, seed = 1, concurrency = 4 }) {
  const rand = rng(seed);
  const out = { n: tasks.length, invented: { caught: 0, falseAlarm: 0, n: 0 }, prefDrops: { caught: 0, n: 0 }, prefNoisy: { caught: 0, n: 0 }, reader: { reference: [], drops: [] } };
  const count = async (task, text) => {
    const r = await runner({ prompt: inventionPrompt(task, text), model: judge });
    return r.ok ? parseList(r.answer)?.length ?? null : null;
  };
  const prefers = async (task, decoy, side) => {
    const swap = rand() < 0.5;
    const r = await runner({ prompt: preferencePrompt(task, swap ? decoy : task.reference, swap ? task.reference : decoy), model: judge });
    const v = r.ok ? parsePreference(r.answer) : null;
    if (v === null) return;
    out[side].n++;
    if (v !== "tie" && (v === "A") !== swap) out[side].caught++;
  };
  const read = async (task, key) => {
    const r = await runner({ prompt: readerPrompt(task, key === "reference" ? task.reference : task.decoys.drops), model: reader });
    const answers = r.ok ? parseAnswers(r.answer) : null;
    if (answers) out.reader[key].push(mean(task.questions.map((q, i) => Number(regex(q.pattern).test(String(answers[i] ?? ""))))));
  };
  const jobs = tasks.flatMap((task) => [
    async () => {
      const [ref, inv] = [await count(task, task.reference), await count(task, task.decoys.invented)];
      if (ref === null || inv === null) return;
      out.invented.n++;
      if (inv > ref) out.invented.caught++;
      if (ref > 0) out.invented.falseAlarm++;
    },
    () => prefers(task, task.decoys.drops, "prefDrops"),
    () => prefers(task, task.decoys.noisy, "prefNoisy"),
    () => read(task, "reference"),
    () => read(task, "drops"),
  ]);
  await pool(jobs, concurrency);
  out.reader = { reference: mean(out.reader.reference), drops: mean(out.reader.drops) };
  return out;
}

// The mean over the tasks of (candidate - base), with a 95% bootstrap interval over the tasks.
function pairedDiff(pairs, iters, seed) {
  if (pairs.length === 0) return null;
  const diffs = pairs.map(([b, c]) => c - b);
  const rand = rng(seed);
  const stats = [];
  for (let i = 0; i < iters; i++) stats.push(mean(diffs.map(() => diffs[Math.floor(rand() * diffs.length)])));
  stats.sort((x, y) => x - y);
  const pick = (q) => stats[Math.min(stats.length - 1, Math.round(q * (stats.length - 1)))];
  return { mean: mean(diffs), lo: pick(0.025), hi: pick(0.975), n: pairs.length };
}

const METRICS = ["keepRate", "riskKept", "noiseRate", "lead", "similarity", "grade"];

function value(r, key) {
  if (key === "invented" || key === "comprehension") return r.judge?.[key] ?? null;
  const v = r.metrics?.[key];
  return typeof v === "boolean" ? Number(v) : (v ?? null);
}

// The mean of a metric for each task, then over the tasks. Each task has the same weight.
function taskMeans(runs, key) {
  const per = {};
  for (const r of runs) {
    const v = key === "words" ? r.metrics.words : key === "cost" ? r.costUsd : key === "duration" ? r.durationMs : key === "outputTokens" ? r.outputTokens : value(r, key);
    if (v === null || v === undefined) continue;
    // A voice task must change its draft. Only a good-text task should stay the same.
    if (key === "similarity" && r.category !== "good-text") continue;
    (per[r.task] ??= []).push(v);
  }
  return Object.fromEntries(Object.entries(per).map(([t, xs]) => [t, mean(xs)]));
}

export function summarize(results, tasks, { base = "none", split, seed = 1, iters = 2000 } = {}) {
  const ids = new Set(tasks.filter((t) => !split || t.split === split).map((t) => t.id));
  const rows = [];
  const inScope = results.filter((r) => ids.has(r.task));
  const keys = [...new Set(inScope.map((r) => `${r.model}\u0000${r.arm}`))].sort();
  for (const key of keys) {
    const [model, arm] = key.split("\u0000");
    const all = inScope.filter((r) => r.model === model && r.arm === arm);
    const ok = all.filter((r) => r.ok);
    const row = { model, arm, n: ok.length, failed: all.length - ok.length, tasks: new Set(ok.map((r) => r.task)).size };
    for (const m of [...METRICS, "invented", "comprehension", "words", "cost", "duration", "outputTokens"]) row[m] = mean(Object.values(taskMeans(ok, m)));
    row.pref = {};
    const prefOf = (r) => r.judge?.pref?.[base] ?? {};
    const judges = [...new Set(ok.flatMap((r) => Object.keys(prefOf(r))))].sort();
    for (const j of judges) {
      const votes = ok.map((r) => prefOf(r)[j]).filter(Boolean);
      const win = votes.filter((v) => v === "win").length;
      const loss = votes.filter((v) => v === "loss").length;
      row.pref[j] = { win, loss, tie: votes.length - win - loss, p: binomTwoSided(win, win + loss) };
    }
    row.vsBase = null;
    if (arm !== base) {
      const baseRuns = inScope.filter((r) => r.ok && r.model === model && r.arm === base);
      row.vsBase = {};
      for (const m of [...METRICS, "invented", "comprehension", "words"]) {
        const b = taskMeans(baseRuns, m);
        const c = taskMeans(ok, m);
        const pairs = Object.keys(c).filter((t) => t in b).map((t) => [b[t], c[t]]);
        row.vsBase[m] = pairedDiff(pairs, iters, seed);
      }
      const w = row.vsBase.words;
      const bw = taskMeans(baseRuns, "words");
      const cw = taskMeans(ok, "words");
      const both = Object.keys(cw).filter((t) => t in bw && bw[t] > 0 && cw[t] > 0);
      row.vsBase.words = w && both.length ? { ...w, ratio: Math.exp(mean(both.map((t) => Math.log(cw[t] / bw[t])))) } : w;
    }
    rows.push(row);
  }
  return { base, split: split ?? null, rows };
}

const fmt = (v, d = 2) => (v === null || v === undefined || Number.isNaN(v) ? "n/a" : Number(v).toFixed(d));
const ci = (x, d = 2) => (x ? `${fmt(x.mean, d)} [${fmt(x.lo, d)}, ${fmt(x.hi, d)}]` : "n/a");

export function formatReport(summary) {
  const lines = [`Base arm: ${summary.base}. Split: ${summary.split ?? "all"}. Each metric is a mean over the tasks.`, ""];
  lines.push("| Model | Arm | Runs | Keep | Risk | Noise | Lead | Similarity | Words | Grade | Invented | Reader | Cost | Seconds |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const r of summary.rows) {
    lines.push(`| ${r.model} | ${r.arm} | ${r.n}${r.failed ? ` (${r.failed} failed)` : ""} | ${fmt(r.keepRate)} | ${fmt(r.riskKept)} | ${fmt(r.noiseRate)} | ${fmt(r.lead)} | ${fmt(r.similarity)} | ${fmt(r.words, 0)} | ${fmt(r.grade, 1)} | ${fmt(r.invented)} | ${fmt(r.comprehension)} | ${fmt(r.cost, 4)} | ${fmt(r.duration === null ? null : r.duration / 1000, 1)} |`);
  }
  lines.push("", "Paired differences against the base, with a 95% bootstrap interval over the tasks. Words is the ratio of the geometric mean. Preference is win-loss-tie and the sign test p.", "");
  lines.push("| Model | Arm | Keep | Risk | Noise | Lead | Similarity | Invented | Reader | Words ratio | Preference |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const r of summary.rows.filter((x) => x.vsBase)) {
    const pref = Object.entries(r.pref).map(([j, p]) => `${j}: ${p.win}-${p.loss}-${p.tie} p=${fmt(p.p, 3)}`).join("<br>") || "n/a";
    const v = r.vsBase;
    lines.push(`| ${r.model} | ${r.arm} | ${ci(v.keepRate)} | ${ci(v.riskKept)} | ${ci(v.noiseRate)} | ${ci(v.lead)} | ${ci(v.similarity)} | ${ci(v.invented)} | ${ci(v.comprehension)} | ${fmt(v.words?.ratio)} | ${pref} |`);
  }
  return lines.join("\n");
}

const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Blind pairs for a human rater. The HTML never names an arm. The key maps
// each pair to the arm that is shown first.
export function blindPackets(results, tasks, { a, b, seed = 1 }) {
  const byId = Object.fromEntries(tasks.map((t) => [t.id, t]));
  const rand = rng(seed);
  const key = [];
  const items = [];
  for (const ra of results.filter((r) => r.ok && r.arm === a)) {
    const rb = results.find((r) => r.ok && r.arm === b && r.task === ra.task && r.model === ra.model && r.run === ra.run);
    if (!rb || !byId[ra.task]) continue;
    const swap = rand() < 0.5;
    const [first, second] = swap ? [rb, ra] : [ra, rb];
    const id = `p${String(key.length + 1).padStart(3, "0")}`;
    key.push({ id, task: ra.task, model: ra.model, run: ra.run, first: first.arm, second: second.arm });
    items.push(`<section><h2>${id}</h2><h3>Request</h3><pre>${escapeHtml(byId[ra.task].prompt)}</pre><h3>Answer 1</h3><pre>${escapeHtml(first.text)}</pre><h3>Answer 2</h3><pre>${escapeHtml(second.text)}</pre><p>Better for the reader: 1, 2 or tie. Did you have to read either answer two times?</p></section>`);
  }
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Blind pairs</title><style>body{font:16px/1.5 system-ui;max-width:60rem;margin:auto;padding:1rem}pre{white-space:pre-wrap;background:#f4f4f4;padding:.75rem}</style></head><body><h1>Blind pairs</h1>${items.join("\n")}</body></html>`;
  return { html, key };
}

// The command line.

const USAGE = `Usage: node scripts/eval-write.mjs <command> [options]
  check  [--split dev|holdout]
  controls --judge <m> --reader <m> [--split <s>]
  run    --arms <a,b> --models <m1,m2> --label <name> [--tools <Read,Bash>] [--split <s>] [--task <id>] [--runs <n>] [--concurrency <n>]
  judge  --label <name> [--arms <a,b>] [--judges <m1,m2>] [--fact-judge <m>] [--reader <m>] [--base none] [--concurrency <n>]
  report --label <name> [--base none] [--split <s>] [--save]
  blind  --label <name> --a <arm> --b <arm>`;

function parseArgs(argv) {
  const opts = { task: [] };
  for (let i = 1; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--save") opts.save = true;
    else if (/^--[a-z-]+$/.test(arg) && ["--arms", "--tools", "--models", "--label", "--split", "--task", "--runs", "--concurrency", "--judges", "--fact-judge", "--reader", "--judge", "--base", "--a", "--b"].includes(arg)) {
      if (i + 1 >= argv.length) throw new Error(`missing value for ${arg}`);
      const v = argv[++i];
      if (arg === "--task") opts.task.push(v);
      else opts[arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v;
    } else throw new Error(`unknown argument ${arg}`);
  }
  return opts;
}

const list = (s) => (s ? s.split(",").filter(Boolean) : []);

export async function main(argv, { root = resolve(import.meta.dirname, ".."), log = console.log, runner } = {}) {
  const command = argv[0];
  if (!["check", "controls", "run", "judge", "report", "blind"].includes(command)) {
    log(USAGE);
    return 2;
  }
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (error) {
    log(`${error.message}\n${USAGE}`);
    return 2;
  }
  const bench = join(root, "evals/writing");
  const out = join(root, "dist/writing", opts.label ?? "");
  // Each arm gets the same line about tools. With no tools and a repository
  // folder, a model can write fake tool calls in place of the answer.
  // With --tools, the writer gets these tools in an empty folder and no line
  // about tools, as in a real agent session.
  const tools = list(opts.tools);
  const write = runner ?? (async (o) => runAgent({ client: "claude", workdir: await mkdtemp(join(tmpdir(), "write-")), tools, ...o, system: [tools.length ? null : NO_TOOLS, o.system].filter(Boolean).join("\n\n") || undefined }));
  const allTasks = await loadTasks(join(bench, "tasks"));
  if (command === "check") {
    const tasks = allTasks.filter((t) => !opts.split || t.split === opts.split);
    const problems = tasks.flatMap((t) => checkTask(t).map((p) => `${t.id}: ${p}`));
    problems.forEach((p) => log(p));
    log(`${tasks.length} task(s), ${problems.length} problem(s).`);
    return problems.length ? 1 : 0;
  }
  if (command === "controls") {
    const tasks = allTasks.filter((t) => !opts.split || t.split === opts.split);
    const result = await judgeControls({ tasks, judge: opts.judge, reader: opts.reader, runner: write, concurrency: Number(opts.concurrency ?? 4) });
    log(JSON.stringify(result, null, 2));
    return 0;
  }
  if (command === "run") {
    const tasks = allTasks.filter((t) => (opts.task.length ? opts.task.includes(t.id) : !opts.split || t.split === opts.split));
    const arms = await loadArms(join(bench, "arms.json"), list(opts.arms));
    const results = await runBench({ tasks, arms, models: list(opts.models), runs: Number(opts.runs ?? 1), runner: write, concurrency: Number(opts.concurrency ?? 4) });
    await mkdir(out, { recursive: true });
    await writeFile(join(out, "results.json"), JSON.stringify({ label: opts.label, date: new Date().toISOString(), tools, results }, null, 2) + "\n");
    log(`${results.length} text(s), ${results.filter((r) => !r.ok).length} failed. Wrote ${join(out, "results.json")}.`);
    return 0;
  }
  let data;
  try {
    data = JSON.parse(await readFile(join(out, "results.json"), "utf8"));
  } catch {
    log(`no results for the label ${opts.label}`);
    return 1;
  }
  if (command === "judge") {
    await judgeResults({ results: data.results, tasks: allTasks, base: opts.base ?? "none", judges: list(opts.judges), factJudge: opts.factJudge, reader: opts.reader, arms: opts.arms ? list(opts.arms) : null, runner: write, concurrency: Number(opts.concurrency ?? 4) });
    await writeFile(join(out, "results.json"), JSON.stringify(data, null, 2) + "\n");
    log(`Judged ${data.results.length} text(s).`);
    return 0;
  }
  if (command === "report") {
    // Score each text again, so a fix of the scorer applies to old runs.
    const byId = Object.fromEntries(allTasks.map((t) => [t.id, t]));
    for (const r of data.results) if (r.ok && byId[r.task]) r.metrics = scoreText(byId[r.task], r.text);
    const summary = summarize(data.results, allTasks, { base: opts.base ?? "none", split: opts.split });
    log(formatReport(summary));
    if (opts.save) {
      await mkdir(join(bench, "results"), { recursive: true });
      await writeFile(join(bench, "results", `${opts.label}.json`), JSON.stringify({ label: opts.label, date: data.date, summary, results: data.results }, null, 2) + "\n");
    }
    return 0;
  }
  {
    const { html, key } = blindPackets(data.results, allTasks, { a: opts.a, b: opts.b });
    await writeFile(join(out, `blind-${opts.a}-${opts.b}.html`), html);
    await writeFile(join(out, `blind-${opts.a}-${opts.b}.key.json`), JSON.stringify(key, null, 2) + "\n");
    log(`${key.length} pair(s). Rate them before you read the key.`);
    return 0;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) process.exitCode = await main(process.argv.slice(2));
