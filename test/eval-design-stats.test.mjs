import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeTree, removeTree } from "./helpers.mjs";
import { totalTokens, caseScores, pairedBootstrap, tokenCriterion, passRate, ownerRanking, verdict, designReport } from "../scripts/eval-design-stats.mjs";

const script = fileURLToPath(new URL("../scripts/eval-design-stats.mjs", import.meta.url));
const tok = (n) => ({ input: n, output: 0, cacheRead: 0, cacheCreate: 0 });

// An experiment of n holdout cases and four arms. The candidate scores
// cand, the rival scores rival and the baseline scores base on every run.
function build({ n = 20, cand = 4, rival = 4, base = 3, candTokens = 100, rivalTokens = 100, missing = 0 } = {}) {
  const exp = { arms: ["all", "impeccable", "pinned:1854494", "none"], cases: {} };
  const judgments = [];
  for (let i = 0; i < n; i++) {
    const id = `c${String(i).padStart(2, "0")}`;
    exp.cases[id] = { split: "holdout", kind: "design", rubric: ["hierarchy", "fit"], arms: {} };
    for (const [arm, score, tokens] of [["all", cand, candTokens], ["impeccable", rival, rivalTokens], ["pinned:1854494", base, 100], ["none", 2, 100]]) {
      exp.cases[id].arms[arm] = { runs: [1, 2, 3].map((run) => ({ run, status: "pass", tokens: i < missing && arm === "impeccable" && run === 1 ? null : tok(tokens) })) };
      for (const run of [1, 2, 3]) for (const judge of ["a", "b"]) judgments.push({ case: id, arm, run, judge, scores: { hierarchy: score, fit: score } });
    }
  }
  return { exp, judgments };
}

test("totalTokens adds the four counts, or gives null", () => {
  assert.equal(totalTokens({ input: 1, output: 2, cacheRead: 3, cacheCreate: 4 }), 10);
  assert.equal(totalTokens(null), null);
});

test("caseScores averages runs, judges and items; a failed run scores 1; a leak run is discarded", () => {
  const exp = {
    cases: {
      c1: { split: "holdout", rubric: ["hierarchy"], arms: { all: { runs: [{ run: 1, status: "pass" }, { run: 2, status: "fail" }, { run: 3, status: "pass", leak: true }, { run: 4, status: "not run" }, { run: 5, status: "pass" }, { run: 6, status: "ungraded", notRun: ["artifacts:mermaid"] }] } } },
      c2: { split: "dev", rubric: ["hierarchy"], arms: { all: { runs: [{ run: 1, status: "pass" }] } } },
      c3: { split: "dev", arms: { all: { runs: [{ run: 1, status: "fail" }] } } },
    },
  };
  const judgments = [
    { case: "c1", arm: "all", run: 1, judge: "a", scores: { hierarchy: 5, fit: 3 } },
    { case: "c1", arm: "all", run: 1, judge: "b", scores: { hierarchy: 4, fit: 4 } },
    { case: "c1", arm: "all", run: 2, judge: "a", scores: { hierarchy: 5, fit: 5 } },
    { case: "c1", arm: "all", run: 3, judge: "a", scores: { hierarchy: 5, fit: 5 } },
    { case: "c2", arm: "all", run: 1, judge: "a", scores: { hierarchy: 2 } },
  ];
  // Run 1: 4. Run 2 failed: 1. Run 3 leaked. Run 4 did not run. Run 5 has no
  // judgment. Run 6 has a grade part that the harness could not run.
  const s = caseScores(exp, judgments, "all");
  assert.deepEqual(s.scores, { c1: 2.5, c2: 2 });
  assert.deepEqual(s.unjudged, ["c1/5"]);
  assert.deepEqual(s.incomplete, ["c1/6"]);
  assert.deepEqual(caseScores(exp, judgments, "all", "holdout").scores, { c1: 2.5 });
  assert.deepEqual(caseScores(exp, judgments, "none").scores, {});
});

test("pairedBootstrap resamples the cases with a seed", () => {
  const a = pairedBootstrap([0.1, 0.2, 0.3, 0.4], { iters: 10000, seed: 5 });
  const b = pairedBootstrap([0.1, 0.2, 0.3, 0.4], { iters: 10000, seed: 5 });
  assert.deepEqual(a, b);
  assert.equal(a.n, 4);
  assert.ok(Math.abs(a.mean - 0.25) < 1e-9);
  assert.ok(a.lo >= 0.1 && a.lo < 0.25 && a.hi > 0.25 && a.hi <= 0.4);
  assert.deepEqual(pairedBootstrap([]), { n: 0, mean: null, lo: null, hi: null });
});

test("tokenCriterion removes a case with missing usage from all arms, and is not shown above 5%", () => {
  let { exp } = build({ n: 20, candTokens: 90, rivalTokens: 100, missing: 1 });
  let t = tokenCriterion(exp, ["all", "impeccable", "pinned:1854494"], "all", "impeccable");
  assert.deepEqual([t.status, t.removed.length, t.cases, t.candidate, t.rival], ["pass", 1, 19, 90, 100]);
  ({ exp } = build({ n: 20, candTokens: 90, rivalTokens: 100, missing: 2 }));
  t = tokenCriterion(exp, ["all", "impeccable"], "all", "impeccable");
  assert.equal(t.status, "not shown");
  ({ exp } = build({ n: 4, candTokens: 120, rivalTokens: 100 }));
  assert.equal(tokenCriterion(exp, ["all", "impeccable"], "all", "impeccable").status, "fail");
  assert.equal(tokenCriterion({ cases: {} }, ["all"], "all", "impeccable").status, "not shown");
});

test("passRate counts pass runs and leaves out leak and not-run runs", () => {
  const exp = { cases: { c: { split: "holdout", arms: { all: { runs: [{ status: "pass" }, { status: "fail" }, { status: "pass", leak: true }, { status: "not run" }, { status: "ungraded" }, { status: "error" }] } } } } };
  assert.deepEqual(passRate(exp, "all"), { pass: 1, runs: 3, rate: 1 / 3 });
  assert.deepEqual(passRate(exp, "none"), { pass: 0, runs: 0, rate: null });
});

test("ownerRanking reads the blind ranks through the key", () => {
  const ranks = { c1: { A: 1, B: 2 }, c2: { A: 2, B: 1 }, c3: { A: 1, B: 1 } };
  const key = { c1: { A: "all", B: "impeccable" }, c2: { A: "all", B: "impeccable" }, c3: { A: "all", B: "impeccable" }, c4: { A: "all" } };
  assert.deepEqual(ownerRanking(ranks, key, "all", "impeccable"), { cases: 3, atOrAbove: 2 });
  assert.throws(() => ownerRanking({ c9: { A: 1 } }, key, "all", "impeccable"), /no key/);
  // A case that the owner did not fill in is not ranked.
  assert.deepEqual(ownerRanking({ c1: { A: null, B: null } }, key, "all", "impeccable"), { cases: 0, atOrAbove: 0 });
  // Each required arm needs a rank from 1 to the number of arms.
  const key4 = { c1: { A: "all", B: "impeccable", C: "none" } };
  assert.deepEqual(ownerRanking({ c1: { A: 1, B: 2 } }, key4, "all", "impeccable", ["all", "impeccable", "none"]), { cases: 0, atOrAbove: 0 });
  assert.deepEqual(ownerRanking({ c1: { A: 1, B: 2, C: 4 } }, key4, "all", "impeccable", ["all", "impeccable", "none"]), { cases: 0, atOrAbove: 0 });
  assert.deepEqual(ownerRanking({ c1: { A: 1, B: 2, C: 3 } }, key4, "all", "impeccable", ["all", "impeccable", "none"]), { cases: 1, atOrAbove: 1 });
});

test("verdict gives each criterion pass, fail or not shown, and the overall result", () => {
  const ranks = {};
  const key = {};
  for (let i = 0; i < 10; i++) {
    ranks[`c0${i}`] = { A: 1, B: 2, C: 3, D: 4 };
    key[`c0${i}`] = { A: "all", B: "impeccable", C: "pinned:1854494", D: "none" };
  }
  let { exp, judgments } = build({ cand: 4, rival: 4, base: 3, candTokens: 90, rivalTokens: 100 });
  let v = verdict({ exp, judgments, ranks, rankKey: key, iters: 2000 });
  assert.deepEqual(Object.fromEntries(Object.entries(v.criteria).map(([k, c]) => [k, c.status])), { a: "pass", b: "pass", c: "pass", d: "pass", e: "pass" });
  assert.equal(v.result, "shown");
  // Clearly worse than the rival: (a) fails. No gain over the baseline: (c) fails. No ranks: (e) is not shown.
  ({ exp, judgments } = build({ cand: 3, rival: 4, base: 3 }));
  v = verdict({ exp, judgments, iters: 2000 });
  assert.deepEqual([v.criteria.a.status, v.criteria.c.status, v.criteria.e.status, v.result], ["fail", "fail", "not shown", "not shown"]);
  // An interval that crosses the margin is too wide to decide.
  ({ exp, judgments } = build({ n: 4, cand: 4, rival: 4 }));
  judgments = judgments.map((j) => (j.arm === "all" && j.case === "c00" ? { ...j, scores: { hierarchy: 1, fit: 1 } } : j));
  v = verdict({ exp, judgments, iters: 2000 });
  assert.equal(v.criteria.a.status, "not shown");
  // A lower pass rate by more than 5 points fails (d).
  ({ exp, judgments } = build({ n: 20 }));
  for (const c of Object.values(exp.cases)) c.arms.all.runs[0].status = "fail";
  assert.equal(verdict({ exp, judgments, iters: 500 }).criteria.d.status, "fail");
  // A case of another kind is not part of the comparison.
  ({ exp, judgments } = build({ n: 20 }));
  for (const c of Object.values(exp.cases)) c.kind = null;
  assert.equal(verdict({ exp, judgments, iters: 100 }).criteria.a.n, 0);
  // Missing usage in an arm outside the three compared arms also removes the case.
  ({ exp, judgments } = build({ n: 20 }));
  exp.arms.push("none");
  for (const c of Object.values(exp.cases).slice(0, 2)) c.arms.none = { runs: [{ run: 1, status: "pass", tokens: null }] };
  assert.equal(verdict({ exp, judgments, iters: 100 }).criteria.b.status, "not shown");
  // No holdout cases: each criterion is not shown.
  v = verdict({ exp: { cases: {} }, judgments: [], iters: 100 });
  assert.ok(Object.values(v.criteria).every((c) => c.status === "not shown"));
  // Fewer than half of the ranked cases at or above the rival fails (e).
  const low = Object.fromEntries(Object.keys(ranks).map((k) => [k, { A: 2, B: 1, C: 3, D: 4 }]));
  ({ exp, judgments } = build({}));
  assert.equal(verdict({ exp, judgments, ranks: low, rankKey: key, iters: 100 }).criteria.e.status, "fail");
});

test("designReport and the CLI print each criterion; the exit code is 0 only when shown", async () => {
  const { exp, judgments } = build({ n: 20, candTokens: 90 });
  const text = designReport(verdict({ exp, judgments, iters: 500 }));
  assert.match(text, /\(a\)/);
  assert.match(text, /\(e\) not shown/);
  assert.match(text, /Result: not shown/);
  const dir = await makeTree({});
  try {
    await writeFile(join(dir, "exp.json"), JSON.stringify(exp));
    await writeFile(join(dir, "j.json"), JSON.stringify(judgments));
    const ranks = {};
    const key = {};
    for (let i = 0; i < 10; i++) {
      ranks[`c0${i}`] = { A: 1, B: 2, C: 3, D: 4 };
      key[`c0${i}`] = { A: "all", B: "impeccable", C: "pinned:1854494", D: "none" };
    }
    await writeFile(join(dir, "ranks.json"), JSON.stringify(ranks));
    await writeFile(join(dir, "key.json"), JSON.stringify(key));
    const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
    let r = run("report", join(dir, "exp.json"), "--judgments", join(dir, "j.json"), "--iters", "500");
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stdout, /Result: not shown/);
    r = run("report", join(dir, "exp.json"), "--judgments", join(dir, "j.json"), "--ranks", join(dir, "ranks.json"), "--rank-key", join(dir, "key.json"), "--iters", "500", "--seed", "3", "--candidate", "all", "--rival", "impeccable", "--baseline", "pinned:1854494", "--split", "holdout");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /Result: shown/);
    for (const bad of [[], ["report"], ["report", "x.json"], ["report", "x.json", "--judgments"], ["report", "x.json", "--judgments", "j", "--bogus", "1"]]) {
      assert.equal(run(...bad).status, 2, bad.join(" "));
    }
  } finally {
    await removeTree(dir);
  }
});

test("verdict is INCOMPLETE with a missing run, an ungraded run or one judge provider", () => {
  let { exp, judgments } = build({ cand: 4, rival: 4, base: 3, candTokens: 90 });
  const ranks = {};
  const key = {};
  for (let i = 0; i < 10; i++) {
    ranks[`c0${i}`] = { A: 1, B: 2, C: 3, D: 4 };
    key[`c0${i}`] = { A: "all", B: "impeccable", C: "pinned:1854494", D: "none" };
  }
  assert.equal(verdict({ exp, judgments, ranks, rankKey: key, iters: 200 }).result, "shown");
  // A missing run of one arm.
  exp.cases.c03.arms.impeccable.runs.pop();
  let v = verdict({ exp, judgments, ranks, rankKey: key, iters: 200 });
  assert.equal(v.result, "INCOMPLETE");
  assert.match(v.gaps.join(" "), /c03 impeccable: 2 of 3 runs/);
  // A run that is not graded.
  ({ exp, judgments } = build({ candTokens: 90 }));
  exp.cases.c01.arms.all.runs[0].status = "ungraded";
  assert.equal(verdict({ exp, judgments, ranks, rankKey: key, iters: 200 }).result, "INCOMPLETE");
  // A passed run that only one provider judged: claude and claude-2 are one provider.
  ({ exp, judgments } = build({ candTokens: 90 }));
  judgments = judgments.map((j) => ({ ...j, judge: j.judge === "a" ? "claude" : "claude-2" }));
  v = verdict({ exp, judgments, ranks, rankKey: key, iters: 200 });
  assert.equal(v.result, "INCOMPLETE");
  assert.match(v.gaps.join(" "), /judge providers/);
  assert.match(designReport(v), /Result: INCOMPLETE/);
  // A planned count of 2 runs is met.
  ({ exp, judgments } = build({ candTokens: 90 }));
  for (const c of Object.values(exp.cases)) for (const a of Object.values(c.arms)) a.runs.pop();
  judgments = judgments.filter((j) => j.run !== 3);
  assert.equal(verdict({ exp, judgments, ranks, rankKey: key, iters: 200, runs: 2 }).result, "shown");
  // A missing run of the none arm.
  ({ exp, judgments } = build({ candTokens: 90 }));
  for (const c of Object.values(exp.cases)) c.arms.none.runs.pop();
  v = verdict({ exp, judgments, ranks, rankKey: key, iters: 200 });
  assert.equal(v.result, "INCOMPLETE");
  assert.match(v.gaps.join(" "), /c00 none: 2 of 3 runs/);
  // Ranks with only the candidate and the rival filled do not count.
  ({ exp, judgments } = build({ candTokens: 90 }));
  const partial = Object.fromEntries(Object.keys(ranks).map((k) => [k, { A: 1, B: 2, C: null, D: null }]));
  v = verdict({ exp, judgments, ranks: partial, rankKey: key, iters: 200 });
  assert.deepEqual([v.criteria.e.cases, v.criteria.e.status, v.result], [0, "not shown", "not shown"]);
});

test("totalTokens counts a missing field as 0, and the owner ranks count only the compared split", () => {
  assert.equal(totalTokens({ input: 5, output: 1 }), 6);
  const { exp, judgments } = build({ candTokens: 90 });
  exp.cases.d1 = { split: "dev", kind: "design", rubric: ["fit"], arms: exp.cases.c00.arms };
  const ranks = { d1: { A: 1, B: 2 } };
  const key = { d1: { A: "all", B: "impeccable" } };
  for (let i = 0; i < 9; i++) {
    ranks[`c0${i}`] = { A: 1, B: 2, C: 3, D: 4 };
    key[`c0${i}`] = { A: "all", B: "impeccable", C: "pinned:1854494", D: "none" };
  }
  assert.equal(verdict({ exp, judgments, ranks, rankKey: key, iters: 100 }).criteria.e.cases, 9);
});

test("a case without rubric items needs no judges and adds no score", () => {
  const { exp, judgments } = build({ n: 20, candTokens: 90 });
  exp.cases.c19.rubric = [];
  const v = verdict({ exp, judgments: judgments.filter((j) => j.case !== "c19"), iters: 100 });
  assert.equal(v.criteria.a.n, 19);
  assert.ok(!v.gaps.some((g) => g.startsWith("c19")));
});

test("the CLI passes --none to the verdict", async () => {
  const { exp, judgments } = build({ candTokens: 90 });
  exp.arms = exp.arms.map((a) => (a === "none" ? "control" : a));
  for (const c of Object.values(exp.cases)) {
    c.arms.control = c.arms.none;
    delete c.arms.none;
  }
  const ranks = {};
  const key = {};
  for (let i = 0; i < 10; i++) {
    ranks[`c0${i}`] = { A: 1, B: 2, C: 3, D: 4 };
    key[`c0${i}`] = { A: "all", B: "impeccable", C: "pinned:1854494", D: "control" };
  }
  const dir = await makeTree({ "exp.json": JSON.stringify(exp), "j.json": JSON.stringify(judgments.map((j) => (j.arm === "none" ? { ...j, arm: "control" } : j))), "r.json": JSON.stringify(ranks), "k.json": JSON.stringify(key) });
  try {
    const r = spawnSync(process.execPath, [script, "report", join(dir, "exp.json"), "--judgments", join(dir, "j.json"), "--ranks", join(dir, "r.json"), "--rank-key", join(dir, "k.json"), "--iters", "200", "--none", "control"], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  } finally {
    await removeTree(dir);
  }
});

test("verdict leaves out a case with compare: false, in every criterion and in the coverage", () => {
  const { exp, judgments } = build({ n: 20, cand: 4, rival: 4 });
  // A route case that the candidate fails, with no judgment and a missing run: it must not count.
  exp.cases.route = { split: "holdout", kind: "design", compare: false, rubric: ["fit"], arms: { all: { runs: [{ run: 1, status: "fail", tokens: tok(1e6) }] }, impeccable: { runs: [{ run: 1, status: "pass", tokens: tok(1) }] } } };
  const v = verdict({ exp, judgments, iters: 200 });
  const w = verdict({ ...build({ n: 20, cand: 4, rival: 4 }), iters: 200 });
  assert.deepEqual(v.gaps, []);
  assert.deepEqual([v.criteria.a.n, v.criteria.b.cases, v.criteria.d.candidate.runs], [w.criteria.a.n, w.criteria.b.cases, w.criteria.d.candidate.runs]);
  assert.deepEqual(v.left, ["route"]);
  assert.match(designReport(v), /Left out of the comparison \(compare: false\): route\./);
  // A dev route case is not part of a holdout verdict, so it is not listed either.
  exp.cases.devroute = { ...exp.cases.route, split: "dev" };
  assert.deepEqual(verdict({ exp, judgments, iters: 200 }).left, ["route"]);
});

test("the owner ranks can use neutral case names that the key maps to case ids", () => {
  const { exp, judgments } = build({ candTokens: 90 });
  const ranks = {};
  const key = {};
  for (let i = 0; i < 10; i++) {
    ranks[`case-${i}`] = { A: 1, B: 2, C: 3, D: 4 };
    key[`case-${i}`] = { case: `c0${i}`, A: "all", B: "impeccable", C: "pinned:1854494", D: "none" };
  }
  const v = verdict({ exp, judgments, ranks, rankKey: key, iters: 200 });
  assert.deepEqual([v.criteria.e.cases, v.criteria.e.status, v.result], [10, "pass", "shown"]);
  // A name whose case is not in the split does not count.
  key["case-0"].case = "zz";
  assert.equal(verdict({ exp, judgments, ranks, rankKey: key, iters: 200 }).criteria.e.cases, 9);
});
