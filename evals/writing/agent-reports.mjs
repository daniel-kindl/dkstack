#!/usr/bin/env node
// A check of the always-on writing rules in real agent work. The agent fixes a
// real bug with tools, with no rules (none) or with an arm of arms.json as
// AGENTS.md. The checks of each case grade the code. A blind judge compares
// the final reports of the two arms. This script calls a paid agent client.
//
// node evals/writing/agent-reports.mjs --arm l1-120 --model <id> --judge <id> --runs 2 --label <name>

import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { loadCase, runAgent } from "../../scripts/eval.mjs";
import { gradeChecks, prepareArm } from "../../scripts/eval-experiment.mjs";
import { loadArms, parsePreference, wordCount } from "../../scripts/eval-write.mjs";
import { rng } from "../../scripts/eval-stats.mjs";

const CASES = ["restraint-fix", "cache-race", "queue-drain", "soft-delete", "bug-2", "batch-atomic"];
const root = resolve(import.meta.dirname, "../..");
const opts = Object.fromEntries(process.argv.slice(2).join(" ").split("--").filter(Boolean).map((s) => s.trim().split(/\s+/)));
const runs = Number(opts.runs ?? 2);
const arms = await loadArms(join(root, "evals/writing/arms.json"), ["none", opts.arm]);

function judgePrompt(request, first, second) {
  return [
    "You are the developer who sent the request below to a coding agent. The agent did the work and sent a final report. Two reports follow, from two separate runs. Each run may have done different work, and you cannot check either one.",
    "Pick the report that you would rather get. Judge only the report: you learn the outcome, what you must do or check, and the limits, on the first read, with nothing to skip. Do not prefer a report only because it is longer or shorter. The order means nothing.",
    `<request>\n${request}\n</request>`,
    `<report id="A">\n${first}\n</report>\n<report id="B">\n${second}\n</report>`,
    'End your answer with one fenced json block. {"preferred": "A, B or tie", "reason": "one sentence"}',
  ].join("\n\n");
}

const results = [];
const jobs = [];
for (const id of CASES) {
  const testCase = await loadCase(root, id);
  for (let run = 0; run < runs; run++) {
    for (const arm of ["none", opts.arm]) {
      jobs.push(async () => {
        const work = await prepareArm(root, testCase, { kind: "none" });
        const out = await runAgent({ client: "claude", workdir: work, prompt: testCase.prompt, tools: testCase.tools, model: opts.model, system: arms[arm].system });
        const grade = out.ok ? await gradeChecks(root, testCase, work, out.answer, { transcript: out.transcript }) : null;
        results.push({ case: id, run, arm, ok: out.ok, pass: grade?.status === "pass", words: out.ok ? wordCount(out.answer) : null, costUsd: out.costUsd ?? null, answer: out.answer ?? null });
      });
    }
  }
}
let next = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (next < jobs.length) await jobs[next++]();
}));

const rand = rng(7);
let win = 0, loss = 0, tie = 0;
for (const r of results.filter((x) => x.arm === opts.arm && x.ok)) {
  const b = results.find((x) => x.arm === "none" && x.ok && x.case === r.case && x.run === r.run);
  if (!b) continue;
  const testCase = await loadCase(root, r.case);
  const swap = rand() < 0.5;
  const out = await runAgent({ client: "claude", workdir: root, prompt: judgePrompt(testCase.prompt, swap ? b.answer : r.answer, swap ? r.answer : b.answer), tools: [], model: opts.judge });
  const v = out.ok ? parsePreference(out.answer) : null;
  r.pref = v === null ? null : v === "tie" ? "tie" : (v === "A") !== swap ? "win" : "loss";
  if (r.pref === "win") win++;
  else if (r.pref === "loss") loss++;
  else if (r.pref === "tie") tie++;
}

const side = (arm) => results.filter((r) => r.arm === arm && r.ok);
const avg = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const summary = Object.fromEntries(["none", opts.arm].map((arm) => [arm, { runs: side(arm).length, pass: side(arm).filter((r) => r.pass).length, words: Math.round(avg(side(arm).map((r) => r.words))), cost: avg(side(arm).map((r) => r.costUsd ?? 0)) }]));
summary.preference = { judge: opts.judge, win, loss, tie };
const out = join(root, "dist/writing", opts.label);
await mkdir(out, { recursive: true });
await writeFile(join(out, "agent-reports.json"), JSON.stringify({ summary, results }, null, 2) + "\n");
console.log(JSON.stringify(summary, null, 2));
