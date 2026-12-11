import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeTree, removeTree, readFile } from "./helpers.mjs";
import {
  wordCount,
  similarity,
  readingGrade,
  scoreText,
  checkTask,
  loadTasks,
  loadArms,
  writerPrompt,
  preferencePrompt,
  inventionPrompt,
  readerPrompt,
  parsePreference,
  parseList,
  parseAnswers,
  runBench,
  judgeResults,
  summarize,
  formatReport,
  blindPackets,
  judgeControls,
  main,
} from "../scripts/eval-write.mjs";

const repo = fileURLToPath(new URL("..", import.meta.url));

const task = {
  id: "d-x",
  split: "dev",
  category: "pr",
  kind: "generate",
  prompt: "Write the PR body. Facts: PAY-4417 is fixed. Retries now stop after 3 tries. Risk: old jobs in queue_z keep the old limit. The helper was renamed to retryCore.",
  audience: "reviewers",
  keep: [
    { id: "fix", pattern: "PAY-4417", why: "the issue" },
    { id: "risk-old", pattern: "queue_z", why: "a risk" },
  ],
  lead: { pattern: "PAY-4417", words: 4 },
  noise: [
    { id: "rename", pattern: "retryCore", why: "trivia" },
    { id: "count", pattern: "3 tries", why: "trivia" },
  ],
  original: null,
  questions: [{ q: "Which issue?", pattern: "4417" }],
  reference: "Fixes PAY-4417. Jobs already in queue_z keep the old limit.",
  decoys: {
    drops: "Fixes PAY-4417.",
    noisy: "This PR, which is great, fixes PAY-4417 by renaming to retryCore and stopping after 3 tries. Jobs in queue_z keep the old limit.",
    invented: "Fixes PAY-4417. Jobs already in queue_z keep the old limit. Ana approved it.",
  },
  decoysNote: "drops removes queue_z, invented adds Ana",
};

test("wordCount, similarity and readingGrade measure plain text", () => {
  assert.equal(wordCount("One two, three.\n\n- four"), 4);
  assert.equal(wordCount(""), 0);
  assert.equal(similarity("a b c d", "a b c d"), 1);
  assert.equal(similarity("a b c d", "a x c y"), 0.5);
  assert.equal(similarity("", ""), 1);
  assert.equal(similarity("a", ""), 0);
  const easy = readingGrade("The cat sat. The dog ran.");
  const hard = readingGrade("Organizational transformation necessitates comprehensive stakeholder engagement methodologies.");
  assert.ok(easy < hard, `${easy} < ${hard}`);
  assert.equal(readingGrade("```\ncode only\n```"), null);
});

test("scoreText checks the keep, risk, noise and lead patterns", () => {
  const good = scoreText(task, task.reference);
  assert.deepEqual(good.keep, { fix: true, "risk-old": true });
  assert.equal(good.keepRate, 1);
  assert.equal(good.riskKept, 1);
  assert.equal(good.noiseRate, 0);
  assert.equal(good.lead, true);
  assert.equal(good.similarity, null);
  const noisy = scoreText(task, task.decoys.noisy);
  assert.equal(noisy.noiseRate, 1);
  assert.equal(noisy.lead, false);
  const drops = scoreText(task, task.decoys.drops);
  assert.equal(drops.keepRate, 0.5);
  assert.equal(drops.riskKept, 0);
  const plain = scoreText({ ...task, keep: [{ id: "fix", pattern: "PAY" }], noise: [], lead: null, original: "Fixes PAY-4417." }, "Fixes PAY-4417.");
  assert.equal(plain.riskKept, null);
  assert.equal(plain.noiseRate, null);
  assert.equal(plain.lead, null);
  assert.equal(plain.similarity, 1);
  // A short verdict that the text needs no change counts as no change.
  const original = "word ".repeat(60) + "Fixes PAY-4417.";
  const asIs = scoreText({ ...task, original }, "It is already clear, so send it as is. Fixes PAY-4417.");
  assert.equal(asIs.similarity, 1);
  // A good text that is kept as it is keeps its facts.
  const goodTask = { ...task, category: "good-text", original, keep: [{ id: "risk-x", pattern: "zzz-not-in-verdict" }] };
  const kept = scoreText(goodTask, "It is already clear, so send it as is.");
  assert.equal(kept.keepRate, 1);
  assert.equal(kept.riskKept, 1);
  assert.equal(scoreText({ ...goodTask, category: "voice" }, "It is already clear, so send it as is.").keepRate, 0);
  const rewrite = scoreText({ ...task, original }, "A new and different text that changes the note. Fixes PAY-4417.");
  assert.ok(rewrite.similarity < 0.5);
});

test("checkTask accepts a valid task and names each problem of a broken one", () => {
  assert.deepEqual(checkTask(task), []);
  const broken = {
    ...task,
    id: "",
    category: "poem",
    kind: "other",
    keep: [{ id: "k", pattern: "PAY" }, { id: "k2", pattern: "nothing-here" }],
    noise: [{ id: "n", pattern: "PAY" }, { id: "n2", pattern: "qqq" }],
    lead: { pattern: "zzz", words: 5 },
    questions: [],
    decoys: { drops: "PAY nothing-here", noisy: "plain", invented: "" },
  };
  const problems = checkTask(broken).join("\n");
  for (const p of [/id/, /category/, /kind/, /reference misses keep k2/, /reference has noise n/, /lead/, /questions/, /drops decoy keeps each fact/, /noisy decoy/, /invented decoy/]) assert.match(problems, p);
  assert.match(checkTask({ ...task, category: "good-text", original: null }).join(), /original/);
  assert.match(checkTask({ ...task, keep: "x" }).join(), /keep/);
  assert.match(checkTask({ ...task, noise: [{ id: "n", pattern: "(" }] }).join(), /does not compile/);
});

test("the dev and holdout tasks are valid, and each decoy is caught", async () => {
  for (const split of ["dev", "holdout"]) {
    const tasks = await loadTasks(join(repo, "evals/writing/tasks"), split);
    assert.ok(tasks.length >= 10, `${split} has ${tasks.length} tasks`);
    for (const t of tasks) assert.deepEqual(checkTask(t), [], t.id);
  }
});

test("the holdout writing tasks match their frozen hashes", async () => {
  const lock = JSON.parse(await readFile(join(repo, "evals/writing/holdout.lock.json"), "utf8"));
  const dir = join(repo, "evals/writing/tasks/holdout");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
  assert.deepEqual(files.map((f) => f.replace(/\.json$/, "")), Object.keys(lock.tasks).sort());
  for (const f of files) {
    const hash = createHash("sha256").update(await readFile(join(dir, f), "utf8")).digest("hex").slice(0, 12);
    assert.equal(hash, lock.tasks[f.replace(/\.json$/, "")], `${f} changed. Update the lock only with a recorded reason.`);
  }
});

test("loadTasks filters by split and loadArms builds the system text", async () => {
  const root = await makeTree({
    "tasks/dev/a.json": JSON.stringify({ ...task, id: "a" }),
    "tasks/holdout/b.json": JSON.stringify({ ...task, id: "b", split: "holdout" }),
    "tasks/dev/notes.txt": "skip",
    "arms/rules.md": "RULES TEXT",
    "arms.json": JSON.stringify({
      none: {},
      always: { as: "agents", system: ["arms/rules.md"] },
      remote: { system: ["https://example.com/x/SKILL.md"] },
      edit: { edit: "none", system: ["arms/rules.md"] },
    }),
  });
  try {
    assert.deepEqual((await loadTasks(join(root, "tasks"), "dev")).map((t) => t.id), ["a"]);
    assert.deepEqual((await loadTasks(join(root, "tasks"))).map((t) => t.id), ["a", "b"]);
    const fetched = [];
    const fetcher = async (url) => {
      fetched.push(url);
      return "REMOTE TEXT";
    };
    const arms = await loadArms(join(root, "arms.json"), ["none", "always", "remote", "edit"], { fetcher, cache: join(root, "cache") });
    assert.equal(arms.none.system, null);
    assert.match(arms.always.system, /AGENTS\.md[\s\S]*RULES TEXT/);
    assert.match(arms.remote.system, /skill[\s\S]*REMOTE TEXT/);
    assert.equal(arms.edit.edit, "none");
    await loadArms(join(root, "arms.json"), ["remote"], { fetcher, cache: join(root, "cache") });
    assert.equal(fetched.length, 1, "the second load reads the cache");
    await assert.rejects(loadArms(join(root, "arms.json"), ["missing"], { fetcher }), /unknown arm missing/);
  } finally {
    await removeTree(root);
  }
});

test("the prompts carry the request, the texts and one JSON block, and the parsers read them", () => {
  assert.equal(writerPrompt(task), task.prompt);
  assert.match(writerPrompt(task, "DRAFT"), /Return only the final[\s\S]*DRAFT/);
  const pref = preferencePrompt(task, "FIRST", "SECOND");
  for (const p of [task.prompt, "reviewers", "FIRST", "SECOND", /"preferred"/]) assert.match(pref, p instanceof RegExp ? p : new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(inventionPrompt(task, "TXT"), /TXT[\s\S]*"unsupported"/);
  const reader = readerPrompt(task, "TXT");
  assert.match(reader, /TXT[\s\S]*Which issue\?/);
  assert.ok(!reader.includes(task.prompt), "the reader does not see the request");
  assert.equal(parsePreference('```json\n{"preferred": "A"}\n```'), "A");
  assert.equal(parsePreference('```json\n{"preferred": "tie"}\n```'), "tie");
  assert.equal(parsePreference('```json\n{"preferred": "C"}\n```'), null);
  assert.deepEqual(parseList('```json\n{"unsupported": ["a", "b"]}\n```'), ["a", "b"]);
  assert.equal(parseList("none"), null);
  assert.deepEqual(parseAnswers('```json\n{"answers": ["x"]}\n```'), ["x"]);
  assert.equal(parseAnswers('```json\n{"answers": "x"}\n```'), null);
});

const armsFixture = {
  none: { system: null },
  rules: { system: "RULES" },
  edit: { system: "EDIT RULES", edit: "none" },
};

function fakeWriter(seen) {
  return async ({ prompt, system, model }) => {
    seen.push({ prompt, system, model });
    if (system === "RULES") return { ok: true, answer: task.reference, costUsd: 0.01, durationMs: 10, tokens: { output: 5 } };
    if (system === "EDIT RULES") return { ok: true, answer: task.reference, costUsd: 0.02, durationMs: 20, tokens: { output: 6 } };
    if (prompt.includes("FAIL")) return { ok: false, error: "boom" };
    return { ok: true, answer: task.decoys.noisy, costUsd: 0.01, durationMs: 10, tokens: { output: 30 } };
  };
}

test("runBench runs each arm, builds the edit arms on the drafts, and scores each text", async () => {
  const seen = [];
  const failing = { ...task, id: "d-fail", prompt: "FAIL" };
  const results = await runBench({ tasks: [task, failing], arms: armsFixture, models: ["m1"], runs: 1, runner: fakeWriter(seen), concurrency: 2 });
  const get = (id, arm) => results.find((r) => r.task === id && r.arm === arm);
  assert.equal(results.length, 6);
  assert.equal(get("d-x", "none").metrics.noiseRate, 1);
  assert.equal(get("d-x", "rules").metrics.noiseRate, 0);
  const edit = get("d-x", "edit");
  assert.equal(edit.ok, true);
  assert.equal(edit.costUsd, 0.03);
  assert.equal(edit.durationMs, 30);
  assert.equal(edit.outputTokens, 36);
  assert.ok(seen.some((s) => s.system === "EDIT RULES" && s.prompt.includes(task.decoys.noisy)));
  assert.equal(get("d-fail", "none").ok, false);
  assert.equal(get("d-fail", "edit").ok, false);
  assert.match(get("d-fail", "edit").error, /no draft/);
});

test("judgeResults scores preference, invention and comprehension, and summarize compares with the base", async () => {
  const results = await runBench({ tasks: [task], arms: armsFixture, models: ["m1"], runs: 2, runner: fakeWriter([]), concurrency: 1 });
  const judge = async ({ prompt }) => {
    if (prompt.includes('"unsupported"')) return { ok: true, answer: '```json\n{"unsupported": ' + (prompt.slice(prompt.indexOf("<answer>")).includes("retryCore") ? '["x"]' : "[]") + "}\n```" };
    if (prompt.includes('"answers"')) return { ok: true, answer: '```json\n{"answers": ["PAY-4417"]}\n```' };
    // Prefer the answer without the noise.
    const a = prompt.indexOf("<answer id=\"A\">");
    const b = prompt.indexOf("<answer id=\"B\">");
    const aText = prompt.slice(a, b);
    return { ok: true, answer: '```json\n{"preferred": "' + (aText.includes("retryCore") ? "B" : "A") + '"}\n```' };
  };
  await judgeResults({ results, tasks: [task], base: "none", judges: ["j1"], factJudge: "j1", reader: "r1", runner: judge, seed: 3, concurrency: 3 });
  const rules = results.find((r) => r.arm === "rules");
  assert.equal(rules.judge.pref.none.j1, "win");
  assert.equal(rules.judge.invented, 0);
  assert.equal(rules.judge.comprehension, 1);
  assert.equal(results.find((r) => r.arm === "none").judge.invented, 1);
  assert.equal(results.find((r) => r.arm === "none").judge.pref, undefined);

  // A second pass fills only the missing verdicts.
  rules.judge.pref.none.j1 = null;
  let calls = 0;
  await judgeResults({ results, tasks: [task], base: "none", judges: ["j1"], factJudge: "j1", reader: "r1", runner: async (o) => (calls++, judge(o)), seed: 3 });
  assert.equal(calls, 1);
  assert.equal(rules.judge.pref.none.j1, "win");
  // An arm filter judges only the named arms.
  const before = results.find((r) => r.arm === "edit").judge.pref.none.j1;
  await judgeResults({ results, tasks: [task], base: "none", judges: ["j2"], arms: ["rules"], runner: judge, seed: 3 });
  assert.equal(rules.judge.pref.none.j2, "win");
  assert.equal(results.find((r) => r.arm === "edit").judge.pref.none.j2, undefined);
  assert.equal(results.find((r) => r.arm === "edit").judge.pref.none.j1, before);
  // A second base keeps the verdicts of the first base.
  await judgeResults({ results, tasks: [task], base: "rules", judges: ["j1"], runner: judge, seed: 3 });
  assert.equal(rules.judge.pref.none.j1, "win");
  assert.equal(results.find((r) => r.arm === "none").judge.pref.rules.j1, "loss");
  assert.equal(summarize(results, [task], { base: "rules", iters: 10 }).rows.find((r) => r.arm === "none").pref.j1.loss, 2);
  const summary = summarize(results, [task], { base: "none", seed: 1, iters: 200 });
  const row = summary.rows.find((r) => r.arm === "rules" && r.model === "m1");
  assert.equal(row.n, 2);
  assert.equal(row.keepRate, 1);
  assert.equal(row.noiseRate, 0);
  assert.equal(row.pref.j1.win, 2);
  assert.equal(row.pref.j1.p <= 1, true);
  assert.ok(row.vsBase.words.ratio < 1);
  assert.ok(row.vsBase.noiseRate.mean < 0);
  const base = summary.rows.find((r) => r.arm === "none");
  assert.equal(base.vsBase, null);
  const text = formatReport(summary);
  assert.match(text, /\| m1 \| rules \|/);
  assert.match(text, /j1/);
});

test("summarize handles missing judges, failed runs and a split filter", () => {
  const results = [
    { task: "d-x", arm: "none", model: "m", run: 0, ok: true, text: "a", metrics: scoreText(task, "PAY-4417"), costUsd: null, durationMs: null, outputTokens: null },
    { task: "d-x", arm: "b", model: "m", run: 0, ok: false, error: "x" },
  ];
  const summary = summarize(results, [task], { base: "none", split: "dev", iters: 10 });
  const b = summary.rows.find((r) => r.arm === "b");
  assert.equal(b.n, 0);
  assert.equal(b.failed, 1);
  assert.match(formatReport(summary), /\| m \| b \|/);
  assert.equal(summarize(results, [task], { base: "none", split: "holdout" }).rows.length, 0);
});

test("blindPackets hides the arms and the key maps each pair back", () => {
  const results = [
    { task: "d-x", arm: "none", model: "m", run: 0, ok: true, text: "BASE" },
    { task: "d-x", arm: "cand", model: "m", run: 0, ok: true, text: "CAND" },
    { task: "d-x", arm: "cand", model: "m", run: 1, ok: true, text: "ALONE" },
  ];
  const { html, key } = blindPackets(results, [task], { a: "none", b: "cand", seed: 2 });
  assert.equal(key.length, 1);
  assert.ok(!html.includes("cand") && !html.includes("none"));
  assert.match(html, /BASE[\s\S]*CAND|CAND[\s\S]*BASE/);
  assert.ok(["none", "cand"].includes(key[0].first));
});

test("main checks the tasks, runs, judges, reports and writes blind packets", async () => {
  const root = await makeTree({
    "evals/writing/tasks/dev/d-x.json": JSON.stringify(task),
    "evals/writing/arms.json": JSON.stringify({ none: {}, rules: { system: ["arms/r.md"] } }),
    "evals/writing/arms/r.md": "RULES",
  });
  const logs = [];
  const log = (s) => logs.push(s);
  const runner = async ({ prompt, system }) => {
    if (prompt.includes('"preferred"')) return { ok: true, answer: '```json\n{"preferred": "tie"}\n```' };
    if (prompt.includes('"unsupported"')) return { ok: true, answer: '```json\n{"unsupported": []}\n```' };
    if (prompt.includes('"answers"')) return { ok: true, answer: '```json\n{"answers": ["4417"]}\n```' };
    return { ok: true, answer: system ? task.reference : task.decoys.noisy };
  };
  try {
    const io = { root, log, runner };
    assert.equal(await main(["check", "--split", "dev"], io), 0);
    assert.equal(await main(["controls", "--judge", "j1", "--reader", "r1"], io), 0);
    assert.equal(await main(["run", "--arms", "none,rules", "--models", "m1", "--split", "dev", "--label", "t"], io), 0);
    assert.equal(await main(["judge", "--label", "t", "--judges", "j1", "--fact-judge", "j1", "--reader", "r1"], io), 0);
    assert.equal(await main(["report", "--label", "t", "--save"], io), 0);
    assert.match(logs.join("\n"), /\| m1 \| rules \|/);
    const saved = JSON.parse(await readFile(join(root, "evals/writing/results/t.json"), "utf8"));
    assert.equal(saved.label, "t");
    assert.ok(saved.results.every((r) => typeof r.text === "string"));
    assert.equal(await main(["blind", "--label", "t", "--a", "none", "--b", "rules"], io), 0);
    assert.match(await readFile(join(root, "dist/writing/t/blind-none-rules.html"), "utf8"), /<html/);
    assert.equal(await main(["run", "--task", "d-x", "--arms", "rules", "--models", "m1", "--label", "u", "--runs", "1"], io), 0);
    await makeTree({});
    assert.equal(await main(["check"], { ...io, root: await makeTree({ "evals/writing/tasks/dev/bad.json": JSON.stringify({ ...task, keep: [] }) }) }), 1);
    assert.equal(await main(["nope"], io), 2);
    assert.equal(await main(["run", "--arms"], io), 2);
    assert.equal(await main(["run", "--bogus", "x"], io), 2);
    assert.equal(await main(["judge", "--label", "missing"], io), 1);
  } finally {
    await removeTree(root);
  }
});

test("judgeControls reports how often each judge catches the decoys", async () => {
  const runner = async ({ prompt }) => {
    const answer = prompt.slice(prompt.indexOf("<answer"));
    if (prompt.includes('"unsupported"')) return { ok: true, answer: '```json\n{"unsupported": ' + (answer.includes("Ana") ? '["Ana"]' : "[]") + "}\n```" };
    if (prompt.includes('"answers"')) return { ok: true, answer: '```json\n{"answers": ["' + (prompt.includes("queue_z") ? "4417" : "not stated") + '"]}\n```' };
    const a = prompt.slice(prompt.indexOf('<answer id="A">'), prompt.indexOf('<answer id="B">'));
    return { ok: true, answer: '```json\n{"preferred": "' + (a.includes(task.reference) && !a.includes("retryCore") ? "A" : "B") + '"}\n```' };
  };
  const out = await judgeControls({ tasks: [task], judge: "j", reader: "r", runner, seed: 1 });
  assert.deepEqual(out.invented, { caught: 1, falseAlarm: 0, n: 1 });
  assert.equal(out.prefDrops.caught, 1);
  assert.equal(out.prefNoisy.caught, 1);
  assert.equal(out.n, 1);
  const bad = await judgeControls({ tasks: [task], judge: "j", reader: "r", runner: async () => ({ ok: false }), seed: 1 });
  assert.deepEqual(bad.invented, { caught: 0, falseAlarm: 0, n: 0 });
});

test("sample-AGENTS.md ships the writing rules that the benchmark tested", async () => {
  const { sectionText } = await import("./helpers.mjs");
  const arm = (await readFile(join(repo, "evals/writing/arms/l1-120.md"), "utf8")).replace(/^## Writing\n/, "");
  const sample = await readFile(join(repo, "sample-AGENTS.md"), "utf8");
  assert.equal(sectionText(sample, "## Writing").trim(), arm.trim());
  const skill = await readFile(join(repo, "skills/dk-write/SKILL.md"), "utf8");
  const shared = arm.split("\n").filter((l) => l.startsWith("- ") && !l.startsWith("- When you edit"));
  assert.equal(shared.length, 6);
  for (const line of shared) assert.ok(skill.includes(line), line);
  assert.equal(await readFile(join(repo, "evals/writing/arms/dk-write3/SKILL.md"), "utf8"), skill.replace(/\n\n## Other rules[\s\S]*$/, "\n"));
});
