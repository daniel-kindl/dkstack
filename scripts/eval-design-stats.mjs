#!/usr/bin/env node
// The statistics of the comparative design evaluation (R-021, AC-021). The
// input is an experiment of scripts/eval-experiment.mjs, the judgments of
// scripts/eval-design-judge.mjs, and optionally the blind ranks of the owner.
//
// - The unit is the case. A case score is the mean over its runs; a run
//   score is the mean over its judges and rubric items.
// - Only the cases of one kind count, by default "design".
// - A run that failed (fail or error) scores 1. A leak run is discarded. A
//   NOT RUN run is left out. An ungraded run has a grade part that the
//   harness could not run: it is left out of the scores and the pass rate,
//   and listed as incomplete. A passed run with no judgment is left out and
//   listed as unjudged.
// - The interval is a paired bootstrap over the cases, 10,000 resamples, seeded.
// - The token value of a case is the mean total tokens of its runs. A case
//   with a run with no usage in any arm leaves criterion (b) in all arms.
//
//   node scripts/eval-design-stats.mjs report <experiment.json> --judgments <file>
//     [--ranks <file> --rank-key <file>] [--candidate all] [--rival impeccable]
//     [--baseline pinned:1854494] [--none none] [--split holdout] [--runs 3] [--iters 10000] [--seed 1]
//
// The result is INCOMPLETE when a compared arm of a case
// has fewer graded runs than planned, or a passed run has judgments from
// fewer than two judge providers.

import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { rng } from "./eval-stats.mjs";

const MARGIN_A = -0.25;
const MAX_REMOVED = 0.05;
const MAX_PASS_GAP = 0.05;
const MIN_RANKED = 10;
const PLANNED_RUNS = 3;
const MIN_PROVIDERS = 2;

// The provider of a judge is its name before "-", "#" or ":", so claude and
// claude-2 (an A/A pass) are one provider.
const provider = (judge) => judge.split(/[-#:]/)[0];

// The gaps that make a verdict INCOMPLETE: a compared arm of a case with fewer
// graded runs than planned (a NOT RUN, leak or ungraded run does not count),
// and a passed run that fewer than two judge providers scored.
function coverageGaps(exp, judgments, arms, split, runs) {
  const providers = {};
  for (const j of judgments) (providers[`${j.case}/${j.arm}/${j.run}`] ??= new Set()).add(provider(j.judge));
  const gaps = [];
  for (const id of caseIds(exp, split)) {
    for (const arm of arms) {
      const graded = runsOf(exp, id, arm).filter((r) => r.status !== "ungraded");
      if (graded.length < runs) gaps.push(`${id} ${arm}: ${graded.length} of ${runs} runs graded`);
      for (const r of hasRubric(exp, id) ? graded.filter((x) => x.status === "pass") : []) {
        const n = providers[`${id}/${arm}/${r.run}`]?.size ?? 0;
        if (n < MIN_PROVIDERS) gaps.push(`${id} ${arm} run ${r.run}: ${n} judge providers`);
      }
    }
  }
  return gaps;
}

const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

export const totalTokens = (t) => (t ? (t.input ?? 0) + (t.output ?? 0) + (t.cacheRead ?? 0) + (t.cacheCreate ?? 0) : null);

// Only a case with rubric items has blind scores.
const hasRubric = (exp, id) => (exp.cases[id].rubric?.length ?? 0) > 0;

// The runs of an arm that count: no leak, and not NOT RUN.
function runsOf(exp, id, arm) {
  return (exp.cases[id]?.arms?.[arm]?.runs ?? []).filter((r) => !r.leak && r.status !== "not run");
}

const caseIds = (exp, split) => Object.keys(exp.cases).filter((id) => !split || (exp.cases[id].split ?? "dev") === split).sort();

export function caseScores(exp, judgments, arm, split) {
  const byRun = {};
  for (const j of judgments.filter((x) => x.arm === arm)) (byRun[`${j.case}/${j.run}`] ??= []).push(...Object.values(j.scores));
  const scores = {};
  const unjudged = [];
  const incomplete = [];
  for (const id of caseIds(exp, split).filter((x) => hasRubric(exp, x))) {
    const values = [];
    for (const r of runsOf(exp, id, arm)) {
      if (r.status === "ungraded") incomplete.push(`${id}/${r.run}`);
      else if (r.status !== "pass") values.push(1);
      else if (byRun[`${id}/${r.run}`]) values.push(mean(byRun[`${id}/${r.run}`]));
      else unjudged.push(`${id}/${r.run}`);
    }
    if (values.length) scores[id] = mean(values);
  }
  return { scores, unjudged, incomplete };
}

// The mean of the case differences, with a 95% interval: resample the cases.
export function pairedBootstrap(diffs, { iters = 10_000, seed = 1 } = {}) {
  if (diffs.length === 0) return { n: 0, mean: null, lo: null, hi: null };
  const rand = rng(seed);
  const stats = [];
  for (let i = 0; i < iters; i++) {
    let s = 0;
    for (let k = 0; k < diffs.length; k++) s += diffs[Math.floor(rand() * diffs.length)];
    stats.push(s / diffs.length);
  }
  stats.sort((a, b) => a - b);
  const at = (q) => stats[Math.min(iters - 1, Math.max(0, Math.round(q * (iters - 1))))];
  return { n: diffs.length, mean: mean(diffs), lo: at(0.025), hi: at(0.975) };
}

function scoreDiff(exp, judgments, a, b, opts) {
  const sa = caseScores(exp, judgments, a, opts.split).scores;
  const sb = caseScores(exp, judgments, b, opts.split).scores;
  const ids = Object.keys(sa).filter((id) => id in sb).sort();
  return pairedBootstrap(ids.map((id) => sa[id] - sb[id]), opts);
}

export function tokenCriterion(exp, arms, candidate, rival, split) {
  const ids = caseIds(exp, split).filter((id) => arms.some((a) => runsOf(exp, id, a).length));
  const removed = ids.filter((id) => arms.some((a) => runsOf(exp, id, a).some((r) => totalTokens(r.tokens) === null)));
  const kept = ids.filter((id) => !removed.includes(id) && runsOf(exp, id, candidate).length && runsOf(exp, id, rival).length);
  const value = (arm) => (kept.length ? median(kept.map((id) => mean(runsOf(exp, id, arm).map((r) => totalTokens(r.tokens))))) : null);
  const out = { cases: kept.length, removed, candidate: value(candidate), rival: value(rival) };
  if (!ids.length || !kept.length || removed.length / ids.length > MAX_REMOVED) return { ...out, status: "not shown" };
  return { ...out, status: out.candidate <= out.rival ? "pass" : "fail" };
}

export function passRate(exp, arm, split) {
  const runs = caseIds(exp, split).flatMap((id) => runsOf(exp, id, arm)).filter((r) => r.status !== "ungraded");
  const pass = runs.filter((r) => r.status === "pass").length;
  return { pass, runs: runs.length, rate: runs.length ? pass / runs.length : null };
}

// ranks: { case: { label: rank } }, 1 is the best. key: { case: { label: arm } }.
// A case counts only when the owner gave each required arm a rank from 1 to
// the number of arms. Ties are allowed.
export function ownerRanking(ranks, key, candidate, rival, arms = [candidate, rival]) {
  let cases = 0;
  let atOrAbove = 0;
  for (const [ref, labels] of Object.entries(ranks)) {
    if (!key[ref]) throw new Error(`no key for the ranked case ${ref}`);
    // A key entry can hold the case id under "case", so the sheet shows no id.
    const rankOf = (arm) => labels[Object.keys(key[ref]).find((l) => l !== "case" && key[ref][l] === arm)];
    const valid = (x) => Number.isInteger(x) && x >= 1 && x <= arms.length;
    if (!arms.every((arm) => valid(rankOf(arm)))) continue;
    cases++;
    if (rankOf(candidate) <= rankOf(rival)) atOrAbove++;
  }
  return { cases, atOrAbove };
}

const f = (x, d = 2) => (typeof x === "number" ? x.toFixed(d) : "n/a");

// The criteria (a) to (e) of AC-021. Each is pass, fail or not shown. The
// result is "shown" only when each criterion passes.
export function verdict({ exp: all, judgments, ranks = null, rankKey = null, candidate = "all", rival = "impeccable", baseline = "pinned:1854494", none = "none", split = "holdout", kind = "design", runs = PLANNED_RUNS, iters = 10_000, seed = 1 }) {
  // A case with compare: false, such as a route case, is graded but not compared.
  const left = Object.keys(all.cases).filter((id) => all.cases[id].kind === kind && all.cases[id].compare === false && (!split || (all.cases[id].split ?? "dev") === split)).sort();
  const exp = { ...all, cases: Object.fromEntries(Object.entries(all.cases).filter(([, c]) => c.kind === kind && c.compare !== false)) };
  // R-021 plans each of the four arms, so each one needs full coverage.
  const required = [...new Set([candidate, rival, baseline, none])];
  const opts = { iters, seed, split };
  const criteria = {};
  const a = scoreDiff(exp, judgments, candidate, rival, opts);
  criteria.a = { ...a, status: a.n === 0 ? "not shown" : a.lo > MARGIN_A ? "pass" : a.hi <= MARGIN_A ? "fail" : "not shown" };
  criteria.a.detail = `${candidate} minus ${rival}: ${f(a.mean)} [${f(a.lo)}, ${f(a.hi)}], n = ${a.n}, margin ${MARGIN_A}${criteria.a.status === "not shown" && a.n ? ", the interval is too wide to decide" : ""}`;
  const b = tokenCriterion(exp, exp.arms ?? required, candidate, rival, split);
  criteria.b = { ...b, detail: `median tokens ${candidate} ${f(b.candidate, 0)}, ${rival} ${f(b.rival, 0)}, ${b.cases} cases, ${b.removed.length} removed for missing usage` };
  const c = scoreDiff(exp, judgments, candidate, baseline, opts);
  criteria.c = { ...c, status: c.n === 0 ? "not shown" : c.lo > 0 ? "pass" : "fail", detail: `${candidate} minus ${baseline}: ${f(c.mean)} [${f(c.lo)}, ${f(c.hi)}], n = ${c.n}` };
  const [pc, pr] = [passRate(exp, candidate, split), passRate(exp, rival, split)];
  criteria.d = { candidate: pc, rival: pr, status: pc.rate === null || pr.rate === null ? "not shown" : pc.rate >= pr.rate - MAX_PASS_GAP ? "pass" : "fail" };
  criteria.d.detail = `objective pass rate ${candidate} ${pc.pass}/${pc.runs}, ${rival} ${pr.pass}/${pr.runs}`;
  // Only the ranks of the compared cases count: the kind and the split of the verdict.
  const ranked = ranks ? Object.fromEntries(Object.entries(ranks).filter(([ref]) => caseIds(exp, split).includes(rankKey?.[ref]?.case ?? ref))) : null;
  const e = ranked && rankKey ? ownerRanking(ranked, rankKey, candidate, rival, required) : { cases: 0, atOrAbove: 0 };
  criteria.e = { ...e, status: e.cases < MIN_RANKED ? "not shown" : e.atOrAbove * 2 >= e.cases ? "pass" : "fail", detail: `${candidate} at or above ${rival} in ${e.atOrAbove} of ${e.cases} ranked cases (at least ${MIN_RANKED} needed)` };
  const lists = required.map((arm) => [arm, caseScores(exp, judgments, arm, split)]);
  const unjudged = lists.flatMap(([arm, s]) => s.unjudged.map((x) => `${arm}:${x}`));
  const incomplete = lists.flatMap(([arm, s]) => s.incomplete.map((x) => `${arm}:${x}`));
  const gaps = coverageGaps(exp, judgments, required, split, runs);
  const result = gaps.length ? "INCOMPLETE" : Object.values(criteria).every((x) => x.status === "pass") ? "shown" : "not shown";
  return { criteria, unjudged, incomplete, gaps, left, result };
}

export function designReport(v) {
  const lines = ["# Design comparison (AC-021)", ""];
  for (const [k, c] of Object.entries(v.criteria)) lines.push(`- (${k}) ${c.status}: ${c.detail}.`);
  if (v.unjudged.length) lines.push(`- Passed runs with no judgment, left out: ${v.unjudged.join(", ")}.`);
  if (v.incomplete.length) lines.push(`- Runs with a grade part that did not run, left out: ${v.incomplete.join(", ")}.`);
  if (v.gaps.length) lines.push(`- Coverage gaps: ${v.gaps.join("; ")}.`);
  if (v.left?.length) lines.push(`- Left out of the comparison (compare: false): ${v.left.join(", ")}.`);
  lines.push("", `Result: ${v.result}.`);
  return lines.join("\n");
}

const USAGE = `Usage: node scripts/eval-design-stats.mjs report <experiment.json> --judgments <file>
  [--ranks <file> --rank-key <file>] [--candidate all] [--rival impeccable] [--baseline pinned:1854494] [--none none]
  [--split holdout] [--runs 3] [--iters 10000] [--seed 1]
Exit codes: 0 shown, 1 not shown, 2 usage error, 3 INCOMPLETE (missing runs, grades or judges).`;

async function main(argv) {
  const [command, ...args] = argv;
  const opts = {};
  const rest = [];
  const names = { "--judgments": "judgments", "--ranks": "ranks", "--rank-key": "rankKey", "--candidate": "candidate", "--rival": "rival", "--baseline": "baseline", "--none": "none", "--split": "split", "--iters": "iters", "--seed": "seed", "--runs": "runs" };
  for (let i = 0; i < args.length; i++) {
    if (names[args[i]]) {
      if (i + 1 >= args.length) return usage(`missing value for ${args[i]}`);
      opts[names[args[i]]] = args[++i];
    } else if (args[i].startsWith("--")) return usage(`unknown argument ${args[i]}`);
    else rest.push(args[i]);
  }
  if (command !== "report" || rest.length !== 1 || !opts.judgments) return usage("give report, an experiment file and --judgments");
  const read = async (file) => JSON.parse(await readFile(file, "utf8"));
  try {
    const v = verdict({
      exp: await read(rest[0]),
      judgments: await read(opts.judgments),
      ranks: opts.ranks ? await read(opts.ranks) : null,
      rankKey: opts.rankKey ? await read(opts.rankKey) : null,
      ...(opts.candidate && { candidate: opts.candidate }),
      ...(opts.rival && { rival: opts.rival }),
      ...(opts.baseline && { baseline: opts.baseline }),
      ...(opts.none && { none: opts.none }),
      ...(opts.split && { split: opts.split }),
      ...(opts.iters && { iters: Number(opts.iters) }),
      ...(opts.seed && { seed: Number(opts.seed) }),
      ...(opts.runs && { runs: Number(opts.runs) }),
    });
    console.log(designReport(v));
    return { shown: 0, "not shown": 1, INCOMPLETE: 3 }[v.result];
  } catch (error) {
    return usage(error.message);
  }
}

function usage(message) {
  console.error(`${message}\n${USAGE}`);
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2));
}
