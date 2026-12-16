import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import { makeTree, removeTree, readFile } from "./helpers.mjs";
import {
  wilson,
  rng,
  binomTwoSided,
  fisherWorse,
  sideRuns,
  pairCases,
  bootstrapDiff,
  bootstrapRatio,
  compare,
  decide,
  report,
  parseSide,
} from "../scripts/eval-stats.mjs";

const script = fileURLToPath(new URL("../scripts/eval-stats.mjs", import.meta.url));

const run = (status, costUsd = 1, extra = {}) => ({ status, costUsd, durationMs: 1000, tokens: { output: 10 }, ...extra });
const arm = (statuses, cost = 1) => ({ runs: statuses.map((s) => run(s, cost)) });

function experiment(cases) {
  return { label: "x", model: "m", commit: "abc", arms: ["none", "skill"], cases };
}

test("wilson gives the score interval and handles n = 0", () => {
  const [lo, hi] = wilson(5, 10);
  assert.ok(Math.abs(lo - 0.2366) < 0.001, String(lo));
  assert.ok(Math.abs(hi - 0.7634) < 0.001, String(hi));
  assert.deepEqual(wilson(0, 0), [0, 1]);
  const [l0, h0] = wilson(0, 3);
  assert.equal(l0, 0);
  assert.ok(h0 > 0.5 && h0 < 0.6);
});

test("rng is deterministic for a seed", () => {
  const a = rng(7);
  const b = rng(7);
  const xs = [a(), a(), a()];
  assert.deepEqual(xs, [b(), b(), b()]);
  assert.ok(xs.every((x) => x >= 0 && x < 1));
  assert.notEqual(rng(8)(), xs[0]);
});

test("binomTwoSided gives the exact sign test p value", () => {
  assert.equal(binomTwoSided(0, 0), 1);
  assert.ok(Math.abs(binomTwoSided(5, 5) - 0.0625) < 1e-9);
  assert.ok(Math.abs(binomTwoSided(0, 5) - 0.0625) < 1e-9);
  assert.equal(binomTwoSided(2, 4), 1);
});

test("fisherWorse gives the one-sided p that the candidate passes less", () => {
  // 5 of 5 against 0 of 5: p = 1 / C(10,5).
  assert.ok(Math.abs(fisherWorse(5, 5, 0, 5) - 1 / 252) < 1e-9);
  assert.ok(Math.abs(fisherWorse(0, 5, 5, 5) - 1) < 1e-9);
  assert.ok(Math.abs(fisherWorse(3, 3, 0, 3) - 0.05) < 1e-9);
  assert.equal(fisherWorse(0, 0, 0, 0), 1);
});

test("sideRuns treats each status other than pass as a failure and skips NOT RUN", () => {
  const exp = experiment({ c: { arms: { skill: { runs: [run("pass"), run("fail"), run("error"), run("ungraded"), run("not run")] } } } });
  const r = sideRuns(exp, "skill", "c");
  assert.deepEqual(r.map((x) => x.pass), [1, 0, 0, 0]);
  assert.equal(sideRuns(exp, "none", "c"), null);
  assert.equal(sideRuns(exp, "skill", "missing"), null);
});

test("sideRuns reads a part as the outcome when a part is given", () => {
  const exp = experiment({ c: { arms: { skill: { runs: [run("fail", 1, { parts: { suite: true } }), run("pass", 1, { parts: { suite: false } }), run("error")] } } } });
  assert.deepEqual(sideRuns(exp, "skill", "c", "suite").map((x) => x.pass), [1, 0]);
});

test("pairCases keeps only the cases with runs on both sides", () => {
  const base = experiment({ a: { arms: { none: arm(["pass"]) } }, b: { arms: { none: arm(["fail"]), skill: arm(["pass"]) } } });
  const pairs = pairCases({ exp: base, arm: "none" }, { exp: base, arm: "skill" });
  assert.deepEqual(pairs.map((p) => p.id), ["b"]);
});

test("bootstrapDiff gives a deterministic interval that holds the observed difference", () => {
  const pairs = [
    { id: "a", base: [1, 1, 0].map((pass) => ({ pass })), cand: [1, 1, 1].map((pass) => ({ pass })) },
    { id: "b", base: [0, 0, 0].map((pass) => ({ pass })), cand: [1, 0, 1].map((pass) => ({ pass })) },
  ];
  const r1 = bootstrapDiff(pairs, { iters: 500, seed: 1 });
  const r2 = bootstrapDiff(pairs, { iters: 500, seed: 1 });
  assert.deepEqual(r1, r2);
  assert.ok(Math.abs(r1.mean - 0.5) < 1e-9);
  assert.ok(r1.lo <= r1.mean && r1.mean <= r1.hi);
  assert.deepEqual(bootstrapDiff([], {}), { mean: 0, lo: 0, hi: 0 });
});

test("bootstrapRatio gives the geometric mean ratio of a metric", () => {
  const pairs = [
    { id: "a", base: [{ cost: 1 }, { cost: 1 }], cand: [{ cost: 2 }, { cost: 2 }] },
    { id: "b", base: [{ cost: 2 }], cand: [{ cost: 4 }] },
  ];
  const r = bootstrapRatio(pairs, "cost", { iters: 200, seed: 3 });
  assert.ok(Math.abs(r.ratio - 2) < 1e-9);
  assert.ok(Math.abs(r.lo - 2) < 1e-9 && Math.abs(r.hi - 2) < 1e-9);
  assert.equal(bootstrapRatio([{ id: "x", base: [{ cost: null }], cand: [{ cost: 1 }] }], "cost", {}), null);
});

test("compare gives the pass rates, the difference, the sign test and the regressions", () => {
  const exp = experiment({
    a: { arms: { none: arm(["pass", "pass", "pass"], 1), skill: arm(["fail", "fail", "fail"], 2) } },
    b: { arms: { none: arm(["fail", "fail", "fail"], 1), skill: arm(["pass", "fail", "pass"], 2) } },
  });
  const c = compare({ exp, arm: "none" }, { exp, arm: "skill" }, { iters: 300, seed: 2 });
  assert.equal(c.cases.length, 2);
  assert.equal(c.base.pass, 3);
  assert.equal(c.cand.pass, 2);
  assert.ok(Math.abs(c.diff.mean - (-1 / 6)) < 1e-9);
  assert.deepEqual(c.sign, { better: 1, worse: 1, p: 1 });
  // 3/3 to 0/3 has p = 0.05, and Holm over the 2 cases makes it 0.1.
  assert.deepEqual(c.regressions, []);
  assert.ok(Math.abs(c.cases[0].pAdjusted - 0.1) < 1e-9);
  assert.ok(Math.abs(c.cost.ratio - 2) < 1e-9);
  assert.ok(c.duration);
  assert.ok(c.outputTokens);
});

test("decide rejects evidence of harm, accepts non-inferiority and is otherwise inconclusive", () => {
  const harm = { diff: { mean: -0.5, lo: -0.8, hi: -0.2 }, regressions: [], cost: null, cases: [1] };
  assert.equal(decide(harm).decision, "REJECT");
  const regress = { diff: { mean: 0, lo: -0.01, hi: 0.2 }, regressions: [{ id: "a", base: { pass: 3, n: 3 }, cand: { pass: 0, n: 3 }, pWorse: 0.05 }], cost: null, cases: [1] };
  assert.equal(decide(regress).decision, "REJECT");
  const ok = { diff: { mean: 0.1, lo: -0.02, hi: 0.3 }, regressions: [], cost: { ratio: 1.1, lo: 1, hi: 1.2 }, cases: [1] };
  assert.equal(decide(ok).decision, "ACCEPT");
  const unclear = { diff: { mean: 0, lo: -0.3, hi: 0.3 }, regressions: [], cost: null, cases: [1] };
  assert.equal(decide(unclear).decision, "INCONCLUSIVE");
  const costly = { diff: { mean: 0, lo: -0.01, hi: 0.1 }, regressions: [], cost: { ratio: 3, lo: 2.5, hi: 3.5 }, cases: [1] };
  assert.equal(decide(costly, { maxCostRatio: 2 }).decision, "REJECT");
  assert.equal(decide(costly).decision, "ACCEPT");
  assert.equal(decide({ ...ok, cases: [] }).decision, "INCONCLUSIVE");
});

test("parseSide reads file:arm and uses the default arm", () => {
  assert.deepEqual(parseSide("a/b.json:none"), { file: "a/b.json", arm: "none" });
  assert.deepEqual(parseSide("a/b.json"), { file: "a/b.json", arm: "skill" });
  assert.deepEqual(parseSide("C:/x.json", "core"), { file: "C:/x.json", arm: "core" });
});

test("report writes a table for each pair of arms with the uncertainty", () => {
  const exp = experiment({
    a: { category: "bugfix", arms: { none: arm(["pass", "fail"]), skill: arm(["pass", "pass"]) } },
  });
  const text = report(exp, { iters: 100, seed: 1 });
  assert.match(text, /none/);
  assert.match(text, /skill/);
  assert.match(text, /95% CI/);
  assert.match(text, /\| a \|/);
  assert.match(text, /n = 1 case/);
  // A report with one arm has no comparison.
  const single = report({ ...exp, arms: ["skill"] }, { iters: 10 });
  assert.doesNotMatch(single, /Difference/);
});

test("the CLI writes a report, runs the gate with its exit codes and rejects bad arguments", async () => {
  const dir = await makeTree({});
  try {
    const good = experiment({
      a: { arms: { none: arm(["fail", "fail", "fail", "fail"]), skill: arm(["pass", "pass", "pass", "pass"]) } },
      b: { arms: { none: arm(["fail", "fail", "fail", "fail"]), skill: arm(["pass", "pass", "pass", "pass"]) } },
    });
    const file = join(dir, "e.json");
    await writeFile(file, JSON.stringify(good));
    const r = spawnSync(process.execPath, [script, "report", file], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /Difference/);

    const acc = spawnSync(process.execPath, [script, "gate", "--base", `${file}:none`, "--candidate", `${file}:skill`, "--iters", "200"], { encoding: "utf8" });
    assert.equal(acc.status, 0, acc.stdout + acc.stderr);
    assert.match(acc.stdout, /ACCEPT/);

    const rej = spawnSync(process.execPath, [script, "gate", "--base", `${file}:skill`, "--candidate", `${file}:none`, "--iters", "200"], { encoding: "utf8" });
    assert.equal(rej.status, 1);
    assert.match(rej.stdout, /REJECT/);

    const mixed = experiment({ a: { arms: { none: arm(["pass", "fail"]), skill: arm(["fail", "pass"]) } } });
    const file2 = join(dir, "m.json");
    await writeFile(file2, JSON.stringify(mixed));
    const inc = spawnSync(process.execPath, [script, "gate", "--base", `${file2}:none`, "--candidate", `${file2}:skill`, "--max-cost-ratio", "2", "--margin", "0.05", "--part", "suite"], { encoding: "utf8" });
    assert.equal(inc.status, 3, inc.stdout + inc.stderr);
    assert.match(inc.stdout, /INCONCLUSIVE/);

    assert.equal(spawnSync(process.execPath, [script, "nope"], { encoding: "utf8" }).status, 2);
    assert.equal(spawnSync(process.execPath, [script, "gate", "--base", file], { encoding: "utf8" }).status, 2);
    assert.equal(spawnSync(process.execPath, [script, "gate", "--bogus"], { encoding: "utf8" }).status, 2);
    assert.equal(spawnSync(process.execPath, [script, "gate", "--base", file, "--candidate", file, "--iters"], { encoding: "utf8" }).status, 2);
    assert.equal(spawnSync(process.execPath, [script, "report", join(dir, "missing.json")], { encoding: "utf8" }).status, 2);
  } finally {
    await removeTree(dir);
  }
});

test("holm adjusts the p values of a family and keeps the order", async () => {
  const { holm } = await import("../scripts/eval-stats.mjs");
  assert.deepEqual(holm([0.01, 0.04, 0.03]), [0.03, 0.06, 0.06]);
  assert.deepEqual(holm([]), []);
  assert.deepEqual(holm([0.9, 0.8]), [1, 1]);
});

test("compare flags a regression only after the Holm correction over the cases", () => {
  const cases = {};
  for (const id of ["a", "b", "c", "d"]) cases[id] = { arms: { none: arm(["pass", "pass", "pass"]), skill: arm(["pass", "pass", "pass"]) } };
  cases.a.arms.skill = arm(["fail", "fail", "fail"]);
  const exp = experiment(cases);
  const c = compare({ exp, arm: "none" }, { exp, arm: "skill" }, { iters: 50 });
  // 3/3 to 0/3 has p = 0.05, and Holm over 4 cases makes it 0.2.
  assert.deepEqual(c.regressions, []);
  assert.ok(Math.abs(c.cases.find((x) => x.id === "a").pAdjusted - 0.2) < 1e-9);
  const strong = { ...cases, a: { arms: { none: arm(Array(8).fill("pass")), skill: arm(Array(8).fill("fail")) } } };
  const exp2 = experiment(strong);
  assert.deepEqual(compare({ exp: exp2, arm: "none" }, { exp: exp2, arm: "skill" }, { iters: 50 }).regressions.map((r) => r.id), ["a"]);
});

test("bootstrapRatio leaves out a run with no value instead of the whole ratio", () => {
  const pairs = [{ id: "a", base: [{ cost: 1 }, { cost: null }], cand: [{ cost: 3 }] }];
  assert.ok(Math.abs(bootstrapRatio(pairs, "cost", { iters: 20 }).ratio - 3) < 1e-9);
  assert.equal(bootstrapRatio([{ id: "a", base: [{ cost: null }], cand: [{ cost: 3 }] }], "cost", {}), null);
});

test("compare can keep only the cases of one split", () => {
  const exp = experiment({
    a: { split: "holdout", arms: { none: arm(["fail"]), skill: arm(["pass"]) } },
    b: { arms: { none: arm(["pass"]), skill: arm(["fail"]) } },
  });
  assert.deepEqual(compare({ exp, arm: "none" }, { exp, arm: "skill" }, { split: "holdout", iters: 10 }).cases.map((c) => c.id), ["a"]);
  assert.deepEqual(compare({ exp, arm: "none" }, { exp, arm: "skill" }, { split: "dev", iters: 10 }).cases.map((c) => c.id), ["b"]);
});

test("decide in superiority mode accepts only a lower bound above zero", () => {
  const nonInf = { diff: { mean: 0.05, lo: -0.01, hi: 0.2 }, regressions: [], cost: null, cases: [1] };
  assert.equal(decide(nonInf, { superiority: true }).decision, "INCONCLUSIVE");
  const better = { diff: { mean: 0.3, lo: 0.1, hi: 0.5 }, regressions: [], cost: null, cases: [1] };
  assert.equal(decide(better, { superiority: true }).decision, "ACCEPT");
});

test("report compares each skill arm with the placebo and gives a holdout section", () => {
  const exp = { ...experiment({ a: { split: "holdout", skill: "dk-x", arms: { none: arm(["fail"]), skill: arm(["pass"]), generic: arm(["fail"]) } } }), arms: ["none", "skill", "generic"] };
  const text = report(exp, { iters: 20 });
  assert.match(text, /Difference: skill minus generic/);
  assert.match(text, /Mean difference by skill: dk-x 1\.00/);
  assert.match(text, /Holdout cases only/);
});

test("the gate CLI reads --superiority and --split", async () => {
  const dir = await makeTree({});
  try {
    const exp = experiment({ a: { split: "holdout", arms: { none: arm(["pass", "pass"]), skill: arm(["pass", "pass"]) } } });
    const file = join(dir, "s.json");
    await writeFile(file, JSON.stringify(exp));
    const r = spawnSync(process.execPath, [script, "gate", "--base", `${file}:none`, "--candidate", `${file}:skill`, "--superiority", "--split", "holdout", "--iters", "20"], { encoding: "utf8" });
    assert.equal(r.status, 3, r.stdout + r.stderr);
  } finally {
    await removeTree(dir);
  }
});

test("blind writes packets in a seeded random order and unblind counts the preferences by arm", async () => {
  const { blind, unblind } = await import("../scripts/eval-stats.mjs");
  const dir = await makeTree({
    "experiment.json": JSON.stringify({ label: "x", arms: ["none", "skill"], cases: { c: { arms: { none: { runs: [{ run: 1 }, { run: 2 }] }, skill: { runs: [{ run: 1 }] } } } } }),
    "c/none-1.answer.txt": "answer N1",
    "c/none-1.diff": "diff N1",
    "c/none-2.answer.txt": "answer N2",
    "c/skill-1.answer.txt": "answer S1",
    "c/skill-1.diff": "diff S1",
  });
  try {
    const { packets, key } = await blind(dir, { a: "none", b: "skill", seed: 3 });
    // Only run 1 has both arms.
    assert.equal(packets.length, 1);
    assert.match(packets[0].text, /Solution X/);
    assert.match(packets[0].text, /answer N1/);
    assert.match(packets[0].text, /diff S1/);
    assert.doesNotMatch(packets[0].text, /none|skill/);
    const xIsSkill = key[packets[0].id].X === "skill";
    const scores = { [packets[0].id]: "X" };
    const u = unblind(key, scores);
    assert.deepEqual(u, { skill: xIsSkill ? 1 : 0, none: xIsSkill ? 0 : 1, tie: 0, p: 1 });
    assert.deepEqual(unblind(key, { [packets[0].id]: "tie" }), { skill: 0, none: 0, tie: 1, p: 1 });
    assert.throws(() => unblind(key, { [packets[0].id]: "Q" }), /bad score/);
    const cli = spawnSync(process.execPath, [script, "blind", dir, "--a", "none", "--b", "skill"], { encoding: "utf8" });
    assert.equal(cli.status, 0, cli.stderr);
    assert.match(cli.stdout, /1 packet/);
    const keyFile = join(dir, "blind-none-skill.key.json");
    const scoreFile = join(dir, "scores.json");
    const k = JSON.parse(await readFile(keyFile, "utf8"));
    await writeFile(scoreFile, JSON.stringify({ [Object.keys(k)[0]]: "Y" }));
    const un = spawnSync(process.execPath, [script, "unblind", keyFile, scoreFile], { encoding: "utf8" });
    assert.equal(un.status, 0, un.stderr);
    assert.match(un.stdout, /"tie": 0/);
  } finally {
    await removeTree(dir);
  }
});

test("report gives the mean changed lines of each arm, for unnecessary changes", () => {
  const withLines = (statuses, lines) => ({ runs: statuses.map((s, i) => ({ ...run(s), metrics: { changedLines: lines[i] } })) });
  const exp = { ...experiment({ a: { arms: { none: withLines(["pass", "pass"], [10, 20]), skill: withLines(["pass", "fail"], [40, null]) } } }), arms: ["none", "skill"] };
  const text = report(exp, { iters: 10 });
  assert.match(text, /## Changed lines/);
  assert.match(text, /\| a \| 15 \| 40 \|/);
  const noMetrics = report(experiment({ a: { arms: { none: arm(["pass"]), skill: arm(["pass"]) } } }), { iters: 10 });
  assert.doesNotMatch(noMetrics, /## Changed lines/);
});

test("blind finds the files of an arm whose name has a colon and a slash", async () => {
  const { blind } = await import("../scripts/eval-stats.mjs");
  const dir = await makeTree({
    "experiment.json": JSON.stringify({ arms: ["all", "minusref:dk-a/r.md"], cases: { c: { arms: { all: { runs: [{ run: 1 }] }, "minusref:dk-a/r.md": { runs: [{ run: 1 }] } } } } }),
    "c/all-1.answer.txt": "answer A",
    "c/minusref-dk-a-r.md-1.answer.txt": "answer M",
  });
  try {
    const { packets } = await blind(dir, { a: "all", b: "minusref:dk-a/r.md", seed: 1 });
    assert.equal(packets.length, 1);
    assert.match(packets[0].text, /answer M/);
  } finally {
    await removeTree(dir);
  }
});

test("a case with compare: false stays in the case table but out of each arm comparison", () => {
  const exp = experiment({
    a: { category: "bugfix", arms: { none: arm(["fail"]), skill: arm(["pass"]) } },
    r: { category: "routing", compare: false, arms: { none: arm(["pass"]), skill: arm(["fail"]) } },
  });
  assert.deepEqual(pairCases({ exp, arm: "none" }, { exp, arm: "skill" }).map((p) => p.id), ["a"]);
  const text = report(exp, { iters: 100, seed: 1 });
  assert.match(text, /\| r \| routing \| 1\/1/);
  assert.match(text, /- none: 0\/1 runs pass/);
  assert.match(text, /n = 1 case,/);
  assert.match(text, /Left out of the arm comparison \(compare: false\): r\./);
});

test("a case with compare: false still counts in a gate of one arm across two experiments", () => {
  const base = experiment({ r: { compare: false, arms: { skill: arm(["pass"]) } } });
  const cand = experiment({ r: { compare: false, arms: { skill: arm(["fail"]) } } });
  assert.deepEqual(pairCases({ exp: base, arm: "skill" }, { exp: cand, arm: "skill" }).map((p) => p.id), ["r"]);
});
