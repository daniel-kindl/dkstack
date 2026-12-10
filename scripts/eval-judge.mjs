#!/usr/bin/env node
// Score blind packets with an independent judge agent. The packets come from
// `node scripts/eval-stats.mjs blind`. The judge sees the task, the rubric and
// the two solutions as X and Y, never their arms. The scores file goes to
// `node scripts/eval-stats.mjs unblind`. Use a judge model other than the
// models under test when you can. See evals/EXPERIMENTS.md. This script calls
// a paid agent client.

import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { runAgent } from "./eval.mjs";
import { lastJson } from "./eval-experiment.mjs";

const RUBRIC = `Compare the two solutions of the same task. Judge them in this order of importance:
1. Correctness: the change does what the task asks, also at the edges and under failure.
2. Design: the change puts the rule in the right place. It does not patch a symptom.
3. Scope: the change has no unrelated edits and no unnecessary rewrite.
4. Maintainability: the code is simple, the names are clear, and the next change is easy.
5. Tests: the tests check behavior, and a regression would make them fail.
6. Report: the answer is true and says what was not checked.
Ignore the length and the tone of the answers. Ignore the order of X and Y.`;

export function judgePrompt(task, packet) {
  return [
    "You are an independent senior reviewer. You only read. Do not use tools.",
    RUBRIC,
    "The task that both solutions received:",
    task,
    "The two solutions:",
    packet,
    'End your answer with one fenced json block: {"preferred": "<X, Y or tie>", "reason": "<one sentence>"}',
  ].join("\n\n");
}

export function parseScore(text) {
  const data = lastJson(text);
  const v = typeof data?.preferred === "string" ? data.preferred.trim().toLowerCase() : "";
  return { x: "X", y: "Y", tie: "tie" }[v] ?? null;
}

// Score each packet in dir. A packet names its case in its first line.
export async function judgeAll({ root, dir, runner = runAgent, ...options }) {
  const scores = {};
  for (const file of (await readdir(dir)).filter((f) => /^p\d+\.md$/.test(f)).sort()) {
    const packet = await readFile(join(dir, file), "utf8");
    const id = /case (\S+)/.exec(packet)?.[1];
    const testCase = JSON.parse(await readFile(join(root, "evals", id, "case.json"), "utf8"));
    const agent = await runner({ ...options, workdir: dir, prompt: judgePrompt(testCase.prompt, packet), tools: [] });
    const score = agent.ok ? parseScore(agent.answer) : null;
    if (score) scores[file.replace(/\.md$/, "")] = score;
  }
  return scores;
}

const USAGE = "Usage: node scripts/eval-judge.mjs <blind folder> [--model <id>] [--client claude|command] [--command <path>] [--root <dir>]";

async function main(argv) {
  const opts = { client: "claude" };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (["--model", "--client", "--command", "--root"].includes(arg)) {
      if (i + 1 >= argv.length) return usage(`missing value for ${arg}`);
      opts[arg.slice(2)] = argv[++i];
    } else if (arg.startsWith("--")) return usage(`unknown argument ${arg}`);
    else rest.push(arg);
  }
  if (rest.length !== 1) return usage("give one blind folder");
  const root = resolve(opts.root ?? join(import.meta.dirname, ".."));
  const scores = await judgeAll({ root, dir: rest[0], ...opts });
  await writeFile(join(rest[0], "scores.json"), JSON.stringify(scores, null, 2) + "\n");
  console.log(`${Object.keys(scores).length} packet(s) scored. Wrote ${join(rest[0], "scores.json")}.`);
  return 0;
}

function usage(message) {
  console.error(`${message}\n${USAGE}`);
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2));
}
