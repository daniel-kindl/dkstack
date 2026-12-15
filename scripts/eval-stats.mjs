#!/usr/bin/env node
// Statistics for the experiments of scripts/eval-experiment.mjs. Compare two
// arms of one experiment, or the same arm of two experiments, case by case.
// Each comparison gives the pass rates, the paired difference with a cluster
// bootstrap interval over the cases, an exact sign test over the cases, the
// cases that regress (one-sided Fisher exact test), and the ratio of cost,
// time and output tokens. The gate turns a comparison into ACCEPT, REJECT or
// INCONCLUSIVE. See evals/EXPERIMENTS.md.
//
// A run that did not pass is a failure, also an error or an ungraded run. A
// NOT RUN run is left out. So an arm cannot look better because it crashed.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

// The Wilson score interval of k passes in n runs.
export function wilson(k, n, z = 1.96) {
  if (n === 0) return [0, 1];
  const p = k / n;
  const den = 1 + (z * z) / n;
  const mid = (p + (z * z) / (2 * n)) / den;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;
  return [Math.max(0, mid - half), Math.min(1, mid + half)];
}

// A small seeded generator (mulberry32), so each report is reproducible.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function choose(n, k) {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

// The exact two-sided sign test: k successes in n trials with p = 0.5.
export function binomTwoSided(k, n) {
  if (n === 0) return 1;
  const tail = Math.min(k, n - k);
  let p = 0;
  for (let i = 0; i <= tail; i++) p += choose(n, i) / 2 ** n;
  return Math.min(1, 2 * p);
}

// The one-sided Fisher exact p value that the candidate passes less often than
// the base: P(X <= candPass), X hypergeometric with the margins of the table.
export function fisherWorse(basePass, baseN, candPass, candN) {
  const total = basePass + candPass;
  const n = baseN + candN;
  if (n === 0) return 1;
  let p = 0;
  for (let x = Math.max(0, total - baseN); x <= Math.min(candPass, total); x++) {
    p += (choose(candN, x) * choose(baseN, total - x)) / choose(n, total);
  }
  return Math.min(1, p);
}

// Holm's step-down adjustment of a family of p values, in the given order.
export function holm(ps) {
  const order = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]);
  const out = new Array(ps.length);
  let running = 0;
  order.forEach(([p, i], k) => {
    running = Math.max(running, Math.min(1, (ps.length - k) * p));
    out[i] = running;
  });
  return out;
}

// The runs of one arm of one case, as { pass, cost, duration, output }. With a
// part, the outcome is that part of the grade, and a run without it is left out.
export function sideRuns(exp, arm, id, part) {
  const runs = exp.cases?.[id]?.arms?.[arm]?.runs;
  if (!runs) return null;
  const out = [];
  for (const r of runs) {
    if (r.status === "not run") continue;
    let pass;
    if (part) {
      if (typeof r.parts?.[part] !== "boolean") continue;
      pass = r.parts[part] ? 1 : 0;
    } else pass = r.status === "pass" ? 1 : 0;
    out.push({ pass, cost: r.costUsd ?? null, duration: r.durationMs ?? null, output: r.tokens?.output ?? null });
  }
  return out;
}

// The cases that have at least one run on each side, sorted by id.
export function pairCases(base, cand, part, split) {
  const ids = Object.keys(base.exp.cases ?? {})
    .filter((id) => id in (cand.exp.cases ?? {}))
    .filter((id) => !split || (base.exp.cases[id].split ?? "dev") === split)
    // compare: false leaves a case out of a comparison of two arms, not out of a gate of one arm.
    .filter((id) => base.arm === cand.arm || base.exp.cases[id].compare !== false)
    .sort();
  const pairs = [];
  for (const id of ids) {
    const b = sideRuns(base.exp, base.arm, id, part);
    const c = sideRuns(cand.exp, cand.arm, id, part);
    if (b?.length && c?.length) pairs.push({ id, category: base.exp.cases[id].category ?? null, skill: base.exp.cases[id].skill ?? null, base: b, cand: c });
  }
  return pairs;
}

const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const rate = (runs) => mean(runs.map((r) => r.pass));
const pick = (xs, rand) => xs[Math.floor(rand() * xs.length)];
const resample = (xs, rand) => xs.map(() => pick(xs, rand));
function percentile(sorted, q) {
  const i = Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))));
  return sorted[i];
}

// The mean over the cases of (candidate pass rate - base pass rate), with a
// 95% interval from a two-stage bootstrap: resample the cases, then the runs.
export function bootstrapDiff(pairs, { iters = 2000, seed = 1 } = {}) {
  if (pairs.length === 0) return { mean: 0, lo: 0, hi: 0 };
  const observed = mean(pairs.map((p) => rate(p.cand) - rate(p.base)));
  const rand = rng(seed);
  const stats = [];
  for (let i = 0; i < iters; i++) {
    const sample = resample(pairs, rand);
    stats.push(mean(sample.map((p) => rate(resample(p.cand, rand)) - rate(resample(p.base, rand)))));
  }
  stats.sort((a, b) => a - b);
  return { mean: observed, lo: percentile(stats, 0.025), hi: percentile(stats, 0.975) };
}

// The geometric mean over the cases of (candidate mean / base mean) of a
// metric, with a 95% bootstrap interval. null when a value is missing or not positive.
export function bootstrapRatio(pairs, key, { iters = 2000, seed = 1 } = {}) {
  const ok = (runs) => runs.filter((r) => typeof r[key] === "number" && r[key] > 0);
  pairs = pairs.map((p) => ({ ...p, base: ok(p.base), cand: ok(p.cand) })).filter((p) => p.base.length && p.cand.length);
  if (pairs.length === 0) return null;
  const logRatio = (p, b, c) => Math.log(mean(c.map((r) => r[key])) / mean(b.map((r) => r[key])));
  const observed = Math.exp(mean(pairs.map((p) => logRatio(p, p.base, p.cand))));
  const rand = rng(seed);
  const stats = [];
  for (let i = 0; i < iters; i++) {
    const sample = resample(pairs, rand);
    stats.push(Math.exp(mean(sample.map((p) => logRatio(p, resample(p.base, rand), resample(p.cand, rand))))));
  }
  stats.sort((a, b) => a - b);
  return { ratio: observed, lo: percentile(stats, 0.025), hi: percentile(stats, 0.975) };
}

// Compare two sides. A side is { exp, arm }.
export function compare(base, cand, { iters = 2000, seed = 1, part, split, alpha = 0.05 } = {}) {
  const pairs = pairCases(base, cand, part, split);
  const count = (side) => ({
    pass: pairs.reduce((s, p) => s + p[side].reduce((t, r) => t + r.pass, 0), 0),
    n: pairs.reduce((s, p) => s + p[side].length, 0),
  });
  const cases = pairs.map((p) => {
    const b = { pass: p.base.reduce((s, r) => s + r.pass, 0), n: p.base.length };
    const c = { pass: p.cand.reduce((s, r) => s + r.pass, 0), n: p.cand.length };
    return { id: p.id, category: p.category, skill: p.skill, base: b, cand: c, diff: c.pass / c.n - b.pass / b.n, pWorse: fisherWorse(b.pass, b.n, c.pass, c.n) };
  });
  holm(cases.map((c) => c.pWorse)).forEach((p, i) => (cases[i].pAdjusted = p));
  const better = cases.filter((c) => c.diff > 0).length;
  const worse = cases.filter((c) => c.diff < 0).length;
  return {
    cases,
    base: count("base"),
    cand: count("cand"),
    diff: bootstrapDiff(pairs, { iters, seed }),
    sign: { better, worse, p: binomTwoSided(better, better + worse) },
    regressions: cases.filter((c) => c.pAdjusted <= alpha),
    cost: bootstrapRatio(pairs, "cost", { iters, seed }),
    duration: bootstrapRatio(pairs, "duration", { iters, seed }),
    outputTokens: bootstrapRatio(pairs, "output", { iters, seed }),
  };
}

// Turn a comparison into a decision. REJECT: the interval of the difference is
// below zero, a case regresses after the Holm correction, or the cost ratio is
// above the limit for sure. ACCEPT: no regression and the lower bound is not
// below -margin (non-inferiority, for a change of a skill), or above zero with
// superiority (for a claim that a skill helps). Else INCONCLUSIVE.
export function decide(c, { margin = 0.05, maxCostRatio = null, superiority = false } = {}) {
  const reasons = [];
  if (c.cases.length === 0) return { decision: "INCONCLUSIVE", reasons: ["no case has runs on both sides"] };
  if (c.diff.hi < 0) reasons.push(`the pass rate is lower: difference ${fmt(c.diff.mean)}, 95% CI [${fmt(c.diff.lo)}, ${fmt(c.diff.hi)}]`);
  for (const r of c.regressions) reasons.push(`case ${r.id} regresses: ${r.base.pass}/${r.base.n} to ${r.cand.pass}/${r.cand.n} (one-sided Fisher p = ${fmt(r.pWorse, 3)}, Holm ${fmt(r.pAdjusted, 3)})`);
  if (maxCostRatio && c.cost && c.cost.lo > maxCostRatio) reasons.push(`the cost ratio ${fmt(c.cost.ratio)} is above ${maxCostRatio} (95% CI from ${fmt(c.cost.lo)})`);
  if (reasons.length) return { decision: "REJECT", reasons };
  if (superiority) {
    if (c.diff.lo > 0) return { decision: "ACCEPT", reasons: [`the pass rate is higher: 95% CI [${fmt(c.diff.lo)}, ${fmt(c.diff.hi)}]`] };
    return { decision: "INCONCLUSIVE", reasons: [`no evidence of a gain: 95% CI [${fmt(c.diff.lo)}, ${fmt(c.diff.hi)}] includes zero`] };
  }
  if (c.diff.lo >= -margin) return { decision: "ACCEPT", reasons: [`no regression, and the lower bound ${fmt(c.diff.lo)} is not below -${margin}`] };
  return { decision: "INCONCLUSIVE", reasons: [`the 95% CI [${fmt(c.diff.lo)}, ${fmt(c.diff.hi)}] includes a loss of more than ${margin}. Run more cases or more runs.`] };
}

const fmt = (x, d = 2) => (typeof x === "number" ? x.toFixed(d) : "n/a");
const ratioText = (r) => (r ? `${fmt(r.ratio)} [${fmt(r.lo)}, ${fmt(r.hi)}]` : "n/a");

// Read "file:arm". A Windows drive letter is part of the file.
export function parseSide(text, defaultArm = "skill") {
  const m = /^(.*\.json):([\w:.-]+)$/.exec(text);
  return m ? { file: m[1], arm: m[2] } : { file: text, arm: defaultArm };
}

function partNames(exp) {
  const names = new Set();
  for (const c of Object.values(exp.cases)) {
    for (const a of Object.values(c.arms ?? {})) for (const r of a.runs ?? []) for (const k of Object.keys(r.parts ?? {})) names.add(k);
  }
  return [...names].sort();
}

// A Markdown report of one experiment: each arm of each case, then each arm
// against the base arm ("none" when it exists).
export function report(exp, opts = {}) {
  const arms = exp.arms ?? [];
  const ids = Object.keys(exp.cases).sort();
  const lines = [`# Experiment ${exp.label}`, "", `Model: ${exp.model ?? "n/a"}. Commit: ${exp.commit ?? "n/a"}. Client: ${exp.clientVersion ?? exp.client ?? "n/a"}. Date: ${exp.date ?? "n/a"}.`, ""];
  lines.push("## Pass rate by case", "", `| case | category | ${arms.join(" | ")} |`, `| --- | --- |${arms.map(() => " --- |").join("")}`);
  for (const id of ids) {
    const cells = arms.map((a) => {
      const r = sideRuns(exp, a, id);
      if (!r || r.length === 0) return "n/a";
      const k = r.reduce((s, x) => s + x.pass, 0);
      const mc = r.filter((x) => typeof x.cost === "number");
      const cost = mc.length ? ` $${fmt(mean(mc.map((x) => x.cost)))}` : "";
      return `${k}/${r.length}${cost}`;
    });
    lines.push(`| ${id} | ${exp.cases[id].category ?? ""} | ${cells.join(" | ")} |`);
  }
  lines.push("");
  // A case with compare: false, such as a route case, is graded but not compared.
  const left = ids.filter((id) => exp.cases[id].compare === false);
  const compared = ids.filter((id) => exp.cases[id].compare !== false);
  if (left.length) lines.push(`Left out of the arm comparison (compare: false): ${left.join(", ")}.`, "");
  const totals = arms.map((a) => {
    const all = compared.flatMap((id) => sideRuns(exp, a, id) ?? []);
    const k = all.reduce((s, x) => s + x.pass, 0);
    const [lo, hi] = wilson(k, all.length);
    return `- ${a}: ${k}/${all.length} runs pass (95% CI ${fmt(lo)} to ${fmt(hi)}, runs are not independent across cases)`;
  });
  lines.push("## Pass rate by arm", "", ...totals, "");
  const lineRows = ids.map((id) => {
    const cells = arms.map((a) => {
      const xs = (exp.cases[id].arms?.[a]?.runs ?? []).map((r) => r.metrics?.changedLines).filter((x) => typeof x === "number");
      return xs.length ? String(Math.round(mean(xs))) : "n/a";
    });
    return cells.some((c) => c !== "n/a") ? `| ${id} | ${cells.join(" | ")} |` : null;
  }).filter(Boolean);
  if (lineRows.length) {
    lines.push("## Changed lines", "", "The mean of the added and removed lines of each run. A large number on a small task can show an unnecessary change.", "", `| case | ${arms.join(" | ")} |`, `| --- |${arms.map(() => " --- |").join("")}`, ...lineRows, "");
  }
  const parts = partNames(exp);
  if (parts.length) {
    lines.push("## Grade parts", "", `| part | ${arms.join(" | ")} |`, `| --- |${arms.map(() => " --- |").join("")}`);
    for (const part of parts) {
      const cells = arms.map((a) => {
        const all = compared.flatMap((id) => sideRuns(exp, a, id, part) ?? []);
        return all.length ? `${all.reduce((s, x) => s + x.pass, 0)}/${all.length}` : "n/a";
      });
      lines.push(`| ${part} | ${cells.join(" | ")} |`);
    }
    lines.push("");
  }
  const baseArm = arms.includes("none") ? "none" : arms[0];
  const pairsToShow = arms.filter((a) => a !== baseArm).map((a) => [baseArm, a]);
  if (arms.includes("generic")) for (const a of arms.filter((x) => x !== baseArm && x !== "generic")) pairsToShow.push(["generic", a]);
  for (const [b, a] of pairsToShow) lines.push(...diffSection(exp, b, a, `Difference: ${a} minus ${b}`, opts));
  if (ids.some((id) => exp.cases[id].split === "holdout")) {
    lines.push("## Holdout cases only", "", "The dev cases were used while the skills were written. Only the holdout cases test a claim.", "");
    for (const [b, a] of pairsToShow) lines.push(...diffSection(exp, b, a, `Holdout: ${a} minus ${b}`, { ...opts, split: "holdout" }));
  }
  return lines.join("\n");
}

function diffSection(exp, baseArm, arm, title, opts) {
  const c = compare({ exp, arm: baseArm }, { exp, arm }, opts);
  const d = decide(c, opts);
  const n = c.cases.length;
  const lines = [`## ${title}`, ""];
  lines.push(`- n = ${n} case${n === 1 ? "" : "s"}, ${c.base.n} and ${c.cand.n} runs.`);
  lines.push(`- Pass rate: ${baseArm} ${c.base.pass}/${c.base.n}, ${arm} ${c.cand.pass}/${c.cand.n}.`);
  lines.push(`- Mean difference over the cases: ${fmt(c.diff.mean)}, 95% CI [${fmt(c.diff.lo)}, ${fmt(c.diff.hi)}] (cluster bootstrap).`);
  lines.push(`- Sign test over the cases: ${c.sign.better} better, ${c.sign.worse} worse, p = ${fmt(c.sign.p, 3)}.`);
  lines.push(`- Cost ratio: ${ratioText(c.cost)}. Time ratio: ${ratioText(c.duration)}. Output token ratio: ${ratioText(c.outputTokens)}.`);
  lines.push(`- Regressions (one-sided Fisher, Holm, p <= 0.05): ${c.regressions.map((r) => r.id).join(", ") || "none"}.`);
  const cats = [...new Set(c.cases.map((x) => x.category ?? "none"))].sort();
  lines.push(`- Mean difference by category: ${cats.map((cat) => `${cat} ${fmt(mean(c.cases.filter((x) => (x.category ?? "none") === cat).map((x) => x.diff)))}`).join(", ")}.`);
  const skills = [...new Set(c.cases.map((x) => x.skill ?? "set"))].sort();
  lines.push(`- Mean difference by skill: ${skills.map((sk) => `${sk} ${fmt(mean(c.cases.filter((x) => (x.skill ?? "set") === sk).map((x) => x.diff)))}`).join(", ")}.`);
  lines.push(`- Gate (non-inferiority): ${d.decision}. ${d.reasons.join(" ")}`);
  lines.push(`- Gate (superiority): ${decide(c, { ...opts, superiority: true }).decision}.`, "");
  return lines;
}

// Words that name an arm or a skill. Blind packets replace them, but the style
// of an answer can still show its arm.
const REDACT = /\bdk(-[a-z]+)?\b|\bskills?\b\/?|SKILL\.md|\bdkstack\b/gi;
const readText = (path) => readFile(path, "utf8").catch(() => "");

// Make blind pairs: for each case and run with an answer in arm a and in arm b,
// one packet with the two solutions as X and Y in a seeded random order.
export async function blind(dir, { a, b, seed = 1 }) {
  const exp = JSON.parse(await readFile(join(dir, "experiment.json"), "utf8"));
  const rand = rng(seed);
  const packets = [];
  const key = {};
  for (const id of Object.keys(exp.cases).sort()) {
    const runsOf = (arm) => new Set((exp.cases[id].arms?.[arm]?.runs ?? []).map((r) => r.run));
    const inB = runsOf(b);
    for (const run of [...runsOf(a)].filter((r) => inB.has(r)).sort((x, y) => x - y)) {
      const sol = {};
      for (const arm of [a, b]) {
        const stem = join(dir, id, `${arm.replace(/[:/]/g, "-")}-${run}`);
        sol[arm] = { answer: await readText(`${stem}.answer.txt`), diff: await readText(`${stem}.diff`) };
      }
      if (!sol[a].answer || !sol[b].answer) continue;
      const flip = rand() < 0.5;
      const pid = `p${String(packets.length + 1).padStart(3, "0")}`;
      key[pid] = { case: id, run, X: flip ? b : a, Y: flip ? a : b };
      const part = (label, arm) => [`## Solution ${label}`, "", "### Answer", "", sol[arm].answer.replace(REDACT, "[redacted]"), "", "### Diff", "", sol[arm].diff.replace(REDACT, "[redacted]") || "(no change)", ""];
      const text = [`# Packet ${pid}: case ${id}`, "", ...part("X", key[pid].X), ...part("Y", key[pid].Y)].join("\n");
      packets.push({ id: pid, text });
    }
  }
  return { packets, key };
}

// Count the preferences of the reviewers by arm. A score is X, Y or tie.
export function unblind(key, scores) {
  const arms = Object.values(key)[0] ? [key[Object.keys(key)[0]].X, key[Object.keys(key)[0]].Y] : [];
  const out = Object.fromEntries(arms.map((a) => [a, 0]));
  out.tie = 0;
  for (const [pid, score] of Object.entries(scores)) {
    if (score === "tie") out.tie++;
    else if (score === "X" || score === "Y") out[key[pid][score]]++;
    else throw new Error(`bad score "${score}" for ${pid}`);
  }
  out.p = binomTwoSided(out[arms[0]], out[arms[0]] + out[arms[1]]);
  return out;
}

const USAGE = `Usage:
  node scripts/eval-stats.mjs report <experiment.json> [--iters <n>]
  node scripts/eval-stats.mjs gate --base <file.json[:arm]> --candidate <file.json[:arm]>
    [--margin <0..1>] [--max-cost-ratio <x>] [--part <name>] [--split dev|holdout] [--superiority]
    [--iters <n>] [--seed <n>]
  node scripts/eval-stats.mjs blind <dist/evals/label> --a <arm> --b <arm> [--seed <n>]
  node scripts/eval-stats.mjs unblind <key.json> <scores.json>
Gate exit codes: 0 ACCEPT, 1 REJECT, 3 INCONCLUSIVE, 2 usage error.`;

function parseOptions(argv) {
  const opts = { iters: 2000, seed: 1 };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const key = { "--a": "a", "--b": "b", "--base": "base", "--candidate": "candidate", "--margin": "margin", "--max-cost-ratio": "maxCostRatio", "--part": "part", "--split": "split", "--iters": "iters", "--seed": "seed" }[arg];
    if (arg === "--superiority") opts.superiority = true;
    else if (key) {
      if (i + 1 >= argv.length) throw new Error(`missing value for ${arg}`);
      const v = argv[++i];
      opts[key] = ["a", "b", "base", "candidate", "part", "split"].includes(key) ? v : Number(v);
    } else if (arg.startsWith("--")) throw new Error(`unknown argument ${arg}`);
    else rest.push(arg);
  }
  return { opts, rest };
}

async function main(argv) {
  const [command, ...args] = argv;
  try {
    const { opts, rest } = parseOptions(args);
    if (command === "report" && rest.length === 1) {
      const exp = JSON.parse(await readFile(rest[0], "utf8"));
      console.log(report(exp, opts));
      return 0;
    }
    if (command === "blind" && rest.length === 1 && opts.a && opts.b) {
      const { packets, key } = await blind(rest[0], opts);
      const out = join(rest[0], `blind-${opts.a}-${opts.b}`.replace(/:/g, "-"));
      await mkdir(out, { recursive: true });
      for (const p of packets) await writeFile(join(out, `${p.id}.md`), p.text);
      await writeFile(`${out}.key.json`, JSON.stringify(key, null, 2) + "\n");
      console.log(`${packets.length} packet(s) in ${out}. Keep ${out}.key.json from the reviewers.`);
      return 0;
    }
    if (command === "unblind" && rest.length === 2) {
      const result = unblind(JSON.parse(await readFile(rest[0], "utf8")), JSON.parse(await readFile(rest[1], "utf8")));
      console.log(JSON.stringify(result, null, 2));
      return 0;
    }
    if (command === "gate" && opts.base && opts.candidate) {
      const b = parseSide(opts.base);
      const c = parseSide(opts.candidate);
      const base = { exp: JSON.parse(await readFile(b.file, "utf8")), arm: b.arm };
      const cand = { exp: JSON.parse(await readFile(c.file, "utf8")), arm: c.arm };
      const result = compare(base, cand, opts);
      const d = decide(result, opts);
      console.log(`${d.decision}: ${c.file}:${c.arm} against ${b.file}:${b.arm}${opts.part ? `, part ${opts.part}` : ""}`);
      console.log(`Cases: ${result.cases.length}. Pass: ${result.base.pass}/${result.base.n} to ${result.cand.pass}/${result.cand.n}. Difference ${fmt(result.diff.mean)} [${fmt(result.diff.lo)}, ${fmt(result.diff.hi)}]. Cost ratio ${ratioText(result.cost)}.`);
      for (const r of d.reasons) console.log(`- ${r}`);
      return { ACCEPT: 0, REJECT: 1, INCONCLUSIVE: 3 }[d.decision];
    }
    throw new Error("bad command");
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2));
}
