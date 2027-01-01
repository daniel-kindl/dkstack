import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  LABELS,
  makeGh,
  parseOptions,
  planSettings,
  readState,
  run,
} from "../skills/set-up-dkstack/scripts/github-settings.mjs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const script = join(repoRoot, "skills", "set-up-dkstack", "scripts", "github-settings.mjs");
const REPO = "me/app";

// A repository with nothing set up yet.
function bareRepo(over = {}) {
  return {
    repo: {
      default_branch: "main",
      allow_squash_merge: true,
      allow_merge_commit: true,
      allow_rebase_merge: true,
      delete_branch_on_merge: false,
      security_and_analysis: {
        secret_scanning: { status: "disabled" },
        secret_scanning_push_protection: { status: "disabled" },
      },
    },
    labels: [{ name: "bug" }, { name: "enhancement" }, { name: "question" }],
    rulesets: [],
    vulnerabilityReporting: false,
    dependabotAlerts: false,
    checks: ["test", "lint"],
    pulls: [{ merged_at: null, head: { sha: "open1" } }, { merged_at: "2026-01-01T00:00:00Z", head: { sha: "abc" } }],
    classicProtection: false,
    ...over,
  };
}

// A repository where each dkstack setting is in place.
function doneRepo() {
  return bareRepo({
    repo: {
      default_branch: "main",
      allow_squash_merge: true,
      squash_merge_commit_title: "PR_TITLE",
      allow_merge_commit: false,
      allow_rebase_merge: false,
      delete_branch_on_merge: true,
      security_and_analysis: {
        secret_scanning: { status: "enabled" },
        secret_scanning_push_protection: { status: "enabled" },
      },
    },
    labels: LABELS.map((l) => ({ name: l.name })),
    rulesets: [
      { name: "dkstack: default branch", target: "branch" },
      { name: "dkstack: release tags", target: "tag" },
    ],
    vulnerabilityReporting: true,
    dependabotAlerts: true,
  });
}

// A fake GitHub API that keeps state, so apply can read its own changes back.
function fakeGitHub(state) {
  const calls = [];
  const gh = async ({ method = "GET", path, body }) => {
    calls.push({ method, path, body });
    const base = `repos/${REPO}`;
    if (method === "GET" && path === base) return { status: 200, data: state.repo };
    if (method === "PATCH" && path === base) {
      const { security_and_analysis: sa, ...rest } = body;
      Object.assign(state.repo, rest);
      if (sa) Object.assign(state.repo.security_and_analysis, sa);
      return { status: 200, data: state.repo };
    }
    const page = /^repos\/me\/app\/labels\?per_page=100&page=(\d+)$/.exec(path);
    if (method === "GET" && page) {
      const n = Number(page[1]);
      return { status: 200, data: state.labels.slice((n - 1) * 100, n * 100) };
    }
    if (method === "POST" && path === `${base}/labels`) {
      state.labels.push({ name: body.name });
      return { status: 201, data: body };
    }
    const rename = /^repos\/me\/app\/labels\/(.+)$/.exec(path);
    if (method === "PATCH" && rename) {
      const label = state.labels.find((l) => l.name === decodeURIComponent(rename[1]));
      label.name = body.new_name;
      return { status: 200, data: label };
    }
    if (method === "GET" && path === `${base}/rulesets?per_page=100`) {
      return { status: 200, data: state.rulesets.map(({ id, name, target, source_type }) => ({ id, name, target, source_type })) };
    }
    if (method === "POST" && path === `${base}/rulesets`) {
      state.rulesets.push({ id: 900 + state.rulesets.length, ...structuredClone(body) });
      return { status: 201, data: body };
    }
    // Each branch ruleset of the fake applies to the default branch.
    if (method === "GET" && path === `${base}/rules/branches/main?per_page=100`) {
      if (state.branchRulesStatus) return { status: state.branchRulesStatus, data: { message: "Forbidden" } };
      const rules = state.rulesets
        .filter((rs) => rs.target === "branch")
        .flatMap((rs) =>
          (rs.rules ?? []).map((r) => ({
            ...r,
            ruleset_source_type: rs.source_type ?? "Repository",
            ruleset_source: rs.source_type === "Organization" ? "org" : REPO,
            ruleset_id: rs.id,
          })),
        );
      return { status: 200, data: rules };
    }
    const one = /^repos\/me\/app\/rulesets\/(\d+)$/.exec(path);
    if (one) {
      const rs = state.rulesets.find((r) => r.id === Number(one[1]));
      if (!rs || rs.source_type === "Organization") return { status: 404, data: { message: "Not Found" } };
      if (method === "PUT") rs.rules = structuredClone(body.rules);
      return { status: 200, data: rs };
    }
    if (path === `${base}/private-vulnerability-reporting`) {
      if (method === "PUT") state.vulnerabilityReporting = true;
      return { status: 200, data: { enabled: state.vulnerabilityReporting } };
    }
    if (path === `${base}/vulnerability-alerts`) {
      if (method === "PUT") state.dependabotAlerts = true;
      return state.dependabotAlerts || method === "PUT" ? { status: 204, data: null } : { status: 404, data: null };
    }
    if (method === "GET" && path === `${base}/pulls?state=closed&per_page=20`) return { status: 200, data: state.pulls };
    if (method === "GET" && path === `${base}/commits/abc/check-runs?per_page=100`) {
      return { status: 200, data: { check_runs: state.checks.map((name) => ({ name })) } };
    }
    if (method === "GET" && path === `${base}/branches/main/protection`) {
      return state.classicProtection ? { status: 200, data: {} } : { status: 404, data: { message: "Branch not protected" } };
    }
    throw new Error(`unexpected call ${method} ${path}`);
  };
  return { gh, calls };
}

const byId = (items) => Object.fromEntries(items.map((i) => [i.id, i]));

test("the labels are the v1 type and priority labels", () => {
  assert.deepEqual(
    LABELS.map((l) => l.name),
    [
      "type:bug",
      "type:feature",
      "type:chore",
      "type:refactor",
      "type:docs",
      "type:research",
      "priority:p0",
      "priority:p1",
      "priority:p2",
      "priority:p3",
    ],
  );
  for (const label of LABELS) {
    assert.match(label.color, /^[0-9a-f]{6}$/);
    assert.ok(label.description.length > 0 && label.description.length <= 100);
  }
});

test("a bare repository gets an add item for each setting", () => {
  const items = byId(planSettings(bareRepo(), parseOptions([])));
  for (const id of [
    "label:type:feature",
    "label:priority:p0",
    "merge:squash-only",
    "merge:delete-branch",
    "security:secret-scanning",
    "security:push-protection",
    "security:vulnerability-reporting",
    "security:dependabot-alerts",
    "ruleset:default-branch",
    "ruleset:release-tags",
  ]) {
    assert.equal(items[id]?.status, "add", id);
  }
});

test("a set-up repository gets only ok items", () => {
  const items = planSettings(doneRepo(), parseOptions([]));
  assert.deepEqual(items.filter((i) => i.status !== "ok"), []);
});

test("a similar label can be renamed in place of a new label", () => {
  const items = byId(planSettings(bareRepo(), parseOptions([])));
  assert.equal(items["rename:bug"].status, "add");
  assert.match(items["rename:bug"].text, /Rename bug to type:bug/);
  assert.equal(items["rename:enhancement"].status, "add");
  assert.equal(items["rename:documentation"], undefined);
  assert.equal(items["rename:question"], undefined);
});

test("label names compare without case", () => {
  const state = bareRepo({ labels: [{ name: "Type:Bug" }] });
  const items = byId(planSettings(state, parseOptions([])));
  assert.equal(items["label:type:bug"].status, "ok");
});

test("the default branch ruleset requires the checks of the last merged pull request, squash merge and no force-push", () => {
  const items = byId(planSettings(bareRepo(), parseOptions([])));
  const body = items["ruleset:default-branch"].request.body;
  assert.equal(body.target, "branch");
  assert.equal(body.enforcement, "active");
  assert.deepEqual(body.bypass_actors, []);
  assert.deepEqual(body.conditions.ref_name.include, ["~DEFAULT_BRANCH"]);
  const rules = Object.fromEntries(body.rules.map((r) => [r.type, r.parameters ?? {}]));
  assert.ok("deletion" in rules && "non_fast_forward" in rules && "required_linear_history" in rules);
  assert.deepEqual(rules.pull_request.allowed_merge_methods, ["squash"]);
  assert.equal(rules.pull_request.required_approving_review_count, 0);
  assert.deepEqual(
    rules.required_status_checks.required_status_checks.map((c) => c.context),
    ["lint", "test"],
  );
  assert.match(items["ruleset:default-branch"].text, /Required checks: lint, test\./);
});

test("with no check on the last merged pull request, the ruleset requires no check and says so", () => {
  const items = byId(planSettings(bareRepo({ checks: [] }), parseOptions([])));
  const body = items["ruleset:default-branch"].request.body;
  assert.ok(!body.rules.some((r) => r.type === "required_status_checks"));
  assert.match(items["ruleset:default-branch"].text, /No check ran on the last merged pull request, so no check is required\./);
});

test("readState reads the checks of the last merged pull request", async () => {
  const { gh, calls } = fakeGitHub(bareRepo());
  const read = await readState(gh, REPO);
  assert.deepEqual(read.checks, ["lint", "test"]);
  assert.ok(calls.some((c) => c.path.includes("commits/abc/check-runs")));
  const none = fakeGitHub(bareRepo({ pulls: [] }));
  assert.deepEqual((await readState(none.gh, REPO)).checks, []);
});

test("other branch rulesets or classic protection make the branch item a note", () => {
  const withRuleset = bareRepo({ rulesets: [{ name: "protect-main", target: "branch" }, { name: "tags", target: "tag" }] });
  const items = byId(planSettings(withRuleset, parseOptions([])));
  assert.equal(items["ruleset:default-branch"].status, "note");
  assert.match(items["ruleset:default-branch"].text, /Already protected by: protect-main\. The script cannot read the rules on the branch/);
  assert.equal(items["ruleset:release-tags"].status, "note");
  assert.match(items["ruleset:release-tags"].text, /Already protected by: tags\./);
  const classic = byId(planSettings(bareRepo({ classicProtection: true }), parseOptions([])));
  assert.equal(classic["ruleset:default-branch"].status, "note");
  assert.match(classic["ruleset:default-branch"].text, /Already protected by: classic branch protection\./);
});

// #421: an existing ruleset of the owner on the default branch.
function protectMain(rules, over = {}) {
  return { id: 7, name: "protect-main", target: "branch", bypass_actors: [], rules, ...over };
}

const CHECKS_ONLY = [
  { type: "required_status_checks", parameters: { strict_required_status_checks_policy: true, required_status_checks: [{ context: "test" }] } },
];

const ALL_RULES = [
  { type: "deletion" },
  { type: "non_fast_forward" },
  { type: "required_linear_history" },
  {
    type: "pull_request",
    parameters: { required_approving_review_count: 1, dismiss_stale_reviews_on_push: true, allowed_merge_methods: ["squash"] },
  },
  { type: "required_status_checks", parameters: { required_status_checks: [{ context: "lint" }, { context: "test" }] } },
];

test("readState reads the rules on the default branch and each repository ruleset that sets them", async () => {
  const org = { id: 3, name: "org-rules", target: "branch", source_type: "Organization", rules: [{ type: "deletion" }] };
  const { gh, calls } = fakeGitHub(bareRepo({ rulesets: [protectMain(CHECKS_ONLY), org] }));
  const read = await readState(gh, REPO);
  assert.deepEqual([...new Set(read.branchRules.map((r) => r.ruleset_id))], [7, 3]);
  assert.deepEqual(read.branchRulesets.map((rs) => rs.name), ["protect-main"]);
  assert.ok(calls.some((c) => c.path === "repos/me/app/rulesets/7"));
  assert.ok(!calls.some((c) => c.path === "repos/me/app/rulesets/3"));
});

test("the plan lists each dkstack rule that the existing rulesets do not have", async () => {
  const { gh } = fakeGitHub(bareRepo({ rulesets: [protectMain(CHECKS_ONLY)] }));
  const items = byId(planSettings({ ...(await readState(gh, REPO)), repoName: REPO }, parseOptions(["--approvals", "1"])));
  const note = items["ruleset:default-branch"];
  assert.equal(note.status, "note");
  assert.match(note.text, /Already protected by: protect-main\./);
  assert.match(note.text, /Each ruleset on a branch applies\. A second ruleset adds its rules to the same branch\. It does not make a second branch\./);
  assert.match(
    note.text,
    /Missing rules: no deletion, no force-push, linear history, a pull request for each change with 1 required approvals, required check lint\./,
  );
  assert.doesNotMatch(note.text, /required check test/);
});

test("an extend item adds only the missing rules to the existing ruleset and keeps its other rules", async () => {
  const pr = { type: "pull_request", parameters: { required_approving_review_count: 0, require_code_owner_review: true } };
  const { gh } = fakeGitHub(bareRepo({ rulesets: [protectMain([...CHECKS_ONLY, pr])] }));
  const items = byId(planSettings({ ...(await readState(gh, REPO)), repoName: REPO }, parseOptions(["--approvals", "1"])));
  const extend = items["ruleset:extend:7"];
  assert.equal(extend.status, "add");
  assert.match(extend.text, /Add the missing rules to the ruleset "protect-main"\. Its other rules stay\. Use this or ruleset:default-branch, not both\./);
  assert.equal(extend.request.method, "PUT");
  assert.equal(extend.request.path, "repos/me/app/rulesets/7");
  const rules = Object.fromEntries(extend.request.body.rules.map((r) => [r.type, r.parameters ?? {}]));
  assert.deepEqual(Object.keys(rules).sort(), ["deletion", "non_fast_forward", "pull_request", "required_linear_history", "required_status_checks"]);
  assert.equal(rules.required_status_checks.strict_required_status_checks_policy, true);
  assert.deepEqual(rules.required_status_checks.required_status_checks.map((c) => c.context), ["test", "lint"]);
  assert.equal(rules.pull_request.required_approving_review_count, 1);
  assert.equal(rules.pull_request.require_code_owner_review, true);
  assert.equal(rules.pull_request.dismiss_stale_reviews_on_push, true);
  assert.equal(extend.request.body.bypass_actors, undefined);
});

test("the plan compares stale review dismissal and squash merge only, and the extend item sets them", async () => {
  const loose = {
    type: "pull_request",
    parameters: { required_approving_review_count: 1, dismiss_stale_reviews_on_push: false, allowed_merge_methods: ["merge", "squash", "rebase"] },
  };
  const rules = [...ALL_RULES.filter((r) => r.type !== "pull_request"), loose];
  const { gh } = fakeGitHub(bareRepo({ rulesets: [protectMain(rules)] }));
  const items = byId(planSettings({ ...(await readState(gh, REPO)), repoName: REPO }, parseOptions(["--approvals", "1"])));
  assert.equal(items["ruleset:default-branch"].status, "note");
  assert.match(items["ruleset:default-branch"].text, /Missing rules: dismiss stale approvals on push, squash merge only\./);
  const pr = items["ruleset:extend:7"].request.body.rules.find((r) => r.type === "pull_request").parameters;
  assert.equal(pr.dismiss_stale_reviews_on_push, true);
  assert.deepEqual(pr.allowed_merge_methods, ["squash"]);
  assert.equal(pr.required_approving_review_count, 1);
});

test("squash merge only holds when the pull request rules together allow only squash", async () => {
  const pr = (methods) => ({ type: "pull_request", parameters: { required_approving_review_count: 1, dismiss_stale_reviews_on_push: true, ...(methods ? { allowed_merge_methods: methods } : {}) } });
  const base = ALL_RULES.filter((r) => r.type !== "pull_request");
  const two = [protectMain([...base, pr(["merge", "squash"])]), { id: 9, name: "more", target: "branch", rules: [pr(["squash", "rebase"])] }];
  const { gh } = fakeGitHub(bareRepo({ rulesets: two }));
  const items = byId(planSettings({ ...(await readState(gh, REPO)), repoName: REPO }, parseOptions(["--approvals", "1"])));
  assert.equal(items["ruleset:default-branch"].status, "ok");
  const open = fakeGitHub(bareRepo({ rulesets: [protectMain([...base, pr(undefined)])] }));
  const openItems = byId(planSettings({ ...(await readState(open.gh, REPO)), repoName: REPO }, parseOptions(["--approvals", "1"])));
  assert.match(openItems["ruleset:default-branch"].text, /Missing rules: squash merge only\./);
});

test("an extend item adds a pull request rule and a check rule when the ruleset has none", async () => {
  const { gh } = fakeGitHub(bareRepo({ rulesets: [protectMain([{ type: "deletion" }])] }));
  const items = byId(planSettings({ ...(await readState(gh, REPO)), repoName: REPO }, parseOptions([])));
  const rules = Object.fromEntries(items["ruleset:extend:7"].request.body.rules.map((r) => [r.type, r.parameters ?? {}]));
  assert.deepEqual(rules.pull_request.allowed_merge_methods, ["squash"]);
  assert.deepEqual(rules.required_status_checks.required_status_checks.map((c) => c.context), ["lint", "test"]);
});

test("existing rulesets with each dkstack rule make the branch item ok and give no extend item", async () => {
  const { gh } = fakeGitHub(bareRepo({ rulesets: [protectMain(ALL_RULES)] }));
  const items = byId(planSettings({ ...(await readState(gh, REPO)), repoName: REPO }, parseOptions(["--approvals", "1"])));
  assert.equal(items["ruleset:default-branch"].status, "ok");
  assert.equal(items["ruleset:extend:7"], undefined);
});

test("the plan names a bypass list, and an organization ruleset gets no extend item", async () => {
  const org = { id: 3, name: "org-rules", target: "branch", source_type: "Organization", rules: [{ type: "deletion" }] };
  const bypass = protectMain(CHECKS_ONLY, { bypass_actors: [{ actor_type: "RepositoryRole", actor_id: 5 }] });
  const { gh } = fakeGitHub(bareRepo({ rulesets: [bypass, org] }));
  const items = byId(planSettings({ ...(await readState(gh, REPO)), repoName: REPO }, parseOptions([])));
  assert.match(items["ruleset:default-branch"].text, /Already protected by: protect-main, org-rules\./);
  assert.match(items["ruleset:default-branch"].text, /The ruleset "protect-main" lets some actors bypass it\./);
  const allBypass = fakeGitHub(bareRepo({ rulesets: [protectMain(ALL_RULES, { bypass_actors: [{ actor_id: 5 }] })] }));
  const withAll = byId(planSettings({ ...(await readState(allBypass.gh, REPO)), repoName: REPO }, parseOptions([])));
  assert.equal(withAll["ruleset:default-branch"].status, "note");
  assert.match(withAll["ruleset:default-branch"].text, /lets some actors bypass it\. No dkstack rule is missing\./);
  assert.equal(withAll["ruleset:extend:7"], undefined);
  assert.ok(items["ruleset:extend:7"]);
  assert.equal(items["ruleset:extend:3"], undefined);
});

test("unreadable branch rules or classic protection ask the owner to compare by hand", async () => {
  const { gh } = fakeGitHub(bareRepo({ rulesets: [protectMain(CHECKS_ONLY)], branchRulesStatus: 403 }));
  const read = await readState(gh, REPO);
  assert.equal(read.branchRules, null);
  const items = byId(planSettings({ ...read, repoName: REPO }, parseOptions([])));
  assert.equal(items["ruleset:default-branch"].status, "note");
  assert.match(items["ruleset:default-branch"].text, /The script cannot read the rules on the branch\. Compare them by hand/);
  assert.equal(items["ruleset:extend:7"], undefined);
  const classic = fakeGitHub(bareRepo({ rulesets: [protectMain(ALL_RULES)], classicProtection: true }));
  const withClassic = byId(planSettings({ ...(await readState(classic.gh, REPO)), repoName: REPO }, parseOptions([])));
  assert.equal(withClassic["ruleset:default-branch"].status, "note");
  assert.match(withClassic["ruleset:default-branch"].text, /The script cannot compare classic branch protection\. Compare it by hand/);
});

test("a branch ruleset that does not apply to the default branch is not named", async () => {
  const { gh } = fakeGitHub(bareRepo({ rulesets: [{ id: 8, name: "release-branches", target: "branch", rules: [] }] }));
  const items = byId(planSettings({ ...(await readState(gh, REPO)), repoName: REPO }, parseOptions([])));
  assert.equal(items["ruleset:default-branch"].status, "add");
});

test("apply of an extend item adds the rules, and the branch item is then ok", async () => {
  const state = bareRepo({ rulesets: [protectMain(CHECKS_ONLY)] });
  const { gh, calls } = fakeGitHub(state);
  const out = output();
  assert.equal(await run(["apply", REPO, "ruleset:extend:7"], gh, out.write), 0, out.text());
  assert.match(out.text(), /^done ruleset:extend:7$/m);
  assert.deepEqual(calls.filter((c) => c.method !== "GET").map((c) => `${c.method} ${c.path}`), ["PUT repos/me/app/rulesets/7"]);
  const after = byId(planSettings({ ...(await readState(gh, REPO)), repoName: REPO }, parseOptions([])));
  assert.equal(after["ruleset:default-branch"].status, "ok");
});

test("apply refuses an extend item together with the branch ruleset, or two extend items", async () => {
  const two = [protectMain(CHECKS_ONLY), protectMain(CHECKS_ONLY, { id: 9, name: "more" })];
  for (const ids of [["ruleset:extend:7", "ruleset:default-branch"], ["ruleset:extend:7", "ruleset:extend:9"]]) {
    const { gh, calls } = fakeGitHub(bareRepo({ rulesets: structuredClone(two) }));
    const out = output();
    assert.equal(await run(["apply", REPO, ...ids], gh, out.write), 2);
    assert.match(out.text(), /change the same setting\. Name only one\./);
    assert.ok(calls.every((c) => c.method === "GET"));
  }
});

test("--checks and --approvals change the default branch ruleset", () => {
  const options = parseOptions(["--checks", "validate", "--approvals", "1"]);
  const items = byId(planSettings(bareRepo(), options));
  const rules = Object.fromEntries(items["ruleset:default-branch"].request.body.rules.map((r) => [r.type, r.parameters ?? {}]));
  assert.equal(rules.pull_request.required_approving_review_count, 1);
  assert.deepEqual(rules.required_status_checks.required_status_checks, [{ context: "validate" }]);
});

test("the release tag ruleset blocks update and deletion of the tag pattern", () => {
  const items = byId(planSettings(bareRepo(), parseOptions(["--tag-pattern", "release-*"])));
  const body = items["ruleset:release-tags"].request.body;
  assert.equal(body.target, "tag");
  assert.deepEqual(body.conditions.ref_name.include, ["refs/tags/release-*"]);
  assert.deepEqual(body.rules.map((r) => r.type).sort(), ["deletion", "non_fast_forward", "update"]);
});

test("an unreadable security setting is a note, not an add", () => {
  const state = bareRepo();
  delete state.repo.security_and_analysis;
  const items = byId(planSettings(state, parseOptions([])));
  assert.equal(items["security:secret-scanning"].status, "note");
  assert.match(items["security:secret-scanning"].text, /cannot read/);
});

test("parseOptions rejects bad values", () => {
  assert.throws(() => parseOptions(["--approvals", "x"]), /--approvals/);
  assert.throws(() => parseOptions(["--approvals", "11"]), /--approvals/);
  assert.throws(() => parseOptions(["--checks"]), /--checks needs a value/);
  assert.throws(() => parseOptions(["--nope"]), /unknown option --nope/);
  assert.deepEqual(parseOptions(["a", "--checks", "x,y", "b"]).rest, ["a", "b"]);
});

test("readState reads each page of labels and the alert and protection settings", async () => {
  const state = bareRepo({ labels: Array.from({ length: 150 }, (_, i) => ({ name: `l${i}` })) });
  const { gh, calls } = fakeGitHub(state);
  const read = await readState(gh, REPO);
  assert.equal(read.labels.length, 150);
  assert.ok(calls.some((c) => c.path.endsWith("page=2")));
  assert.equal(read.dependabotAlerts, false);
  assert.equal(read.classicProtection, false);
  assert.equal(read.vulnerabilityReporting, false);
});

test("readState fails on an API error that is not 404", async () => {
  const gh = async () => ({ status: 403, data: { message: "Must have admin rights" } });
  await assert.rejects(readState(gh, REPO), /403.*admin rights/);
});

function output() {
  const lines = [];
  return { lines, write: (s) => lines.push(s), text: () => lines.join("") };
}

test("plan changes nothing and lists the ids", async () => {
  const { gh, calls } = fakeGitHub(bareRepo());
  const out = output();
  const code = await run(["plan", REPO], gh, out.write);
  assert.equal(code, 0);
  assert.ok(calls.every((c) => c.method === "GET"));
  assert.match(out.text(), /^add {2}merge:squash-only {2}/m);
  assert.match(out.text(), /Nothing is changed\./);
});

test("apply changes only the named items and reads them back", async () => {
  const state = bareRepo();
  const { gh, calls } = fakeGitHub(state);
  const out = output();
  const code = await run(["apply", REPO, "label:type:feature", "rename:bug", "ruleset:release-tags"], gh, out.write);
  assert.equal(code, 0, out.text());
  const writes = calls.filter((c) => c.method !== "GET");
  assert.equal(writes.length, 3);
  assert.ok(state.labels.some((l) => l.name === "type:bug"));
  assert.ok(!state.labels.some((l) => l.name === "bug"));
  assert.equal(state.repo.allow_merge_commit, true);
  assert.match(out.text(), /^done rename:bug$/m);
});

test("apply of each add item leaves a repository with only ok items", async () => {
  const state = bareRepo();
  const { gh } = fakeGitHub(state);
  const ids = planSettings(state, parseOptions([]))
    .filter((i) => i.status === "add" && !i.id.startsWith("rename:"))
    .map((i) => i.id);
  const out = output();
  assert.equal(await run(["apply", REPO, ...ids], gh, out.write), 0, out.text());
  const left = planSettings(await readState(gh, REPO), parseOptions([])).filter((i) => i.status === "add");
  assert.deepEqual(left.map((i) => i.id), []);
});

test("apply refuses an unknown id, a label with its rename, and changes nothing", async () => {
  for (const ids of [["nope"], ["label:type:bug", "rename:bug"]]) {
    const { gh, calls } = fakeGitHub(bareRepo());
    const out = output();
    assert.equal(await run(["apply", REPO, ...ids], gh, out.write), 2);
    assert.ok(calls.every((c) => c.method === "GET"));
  }
});

test("apply of an ok item says it is already set", async () => {
  const { gh, calls } = fakeGitHub(doneRepo());
  const out = output();
  assert.equal(await run(["apply", REPO, "merge:squash-only"], gh, out.write), 0);
  assert.ok(calls.every((c) => c.method === "GET"));
  assert.match(out.text(), /^ok {3}merge:squash-only: already set$/m);
});

test("apply reports an item that the API refused and exits 1", async () => {
  const { gh: base } = fakeGitHub(bareRepo());
  const gh = async (req) =>
    req.method === "PUT" ? { status: 422, data: { message: "not available" } } : base(req);
  const out = output();
  assert.equal(await run(["apply", REPO, "security:dependabot-alerts", "merge:squash-only"], gh, out.write), 1);
  assert.match(out.text(), /^fail security:dependabot-alerts: 422 not available$/m);
  assert.match(out.text(), /^done merge:squash-only$/m);
});

test("run rejects a bad command or repository with exit 2", async () => {
  const out = output();
  assert.equal(await run([], async () => {}, out.write), 2);
  assert.equal(await run(["plan", "not a repo"], async () => {}, out.write), 2);
  assert.equal(await run(["apply", REPO], async () => {}, out.write), 2);
  assert.match(out.text(), /Usage:/);
});

test("makeGh calls gh api with the method, path and JSON body", async () => {
  const seen = [];
  const spawn = (cmd, args, opts) => {
    seen.push({ cmd, args, input: opts.input });
    return { status: 0, stdout: '{"ok":true}', stderr: "" };
  };
  const gh = makeGh(spawn);
  assert.deepEqual(await gh({ method: "POST", path: "repos/me/app/labels", body: { name: "x" } }), {
    status: 200,
    data: { ok: true },
  });
  assert.equal(seen[0].cmd, "gh");
  assert.deepEqual(seen[0].args, ["api", "-X", "POST", "repos/me/app/labels", "--input", "-"]);
  assert.equal(seen[0].input, '{"name":"x"}');
});

test("makeGh returns the HTTP status of a failed call and null for an empty body", async () => {
  const gh404 = makeGh(() => ({ status: 1, stdout: '{"message":"Not Found"}', stderr: "gh: Not Found (HTTP 404)" }));
  assert.deepEqual(await gh404({ path: "x" }), { status: 404, data: { message: "Not Found" } });
  const empty = makeGh(() => ({ status: 0, stdout: "", stderr: "" }));
  assert.deepEqual(await empty({ path: "x" }), { status: 200, data: null });
  const broken = makeGh(() => ({ status: 1, stdout: "", stderr: "gh: command not found", error: undefined }));
  await assert.rejects(broken({ path: "x" }), /gh: command not found/);
  const missing = makeGh(() => ({ error: new Error("spawn gh ENOENT") }));
  await assert.rejects(missing({ path: "x" }), /Install the GitHub CLI/);
});

test("the CLI prints the usage and exits 2 with no arguments", () => {
  const r = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Usage:/);
});

test("a setting that the token cannot read is a note, and the plan goes on", async () => {
  const { gh: base } = fakeGitHub(bareRepo());
  const gh = async (req) =>
    /vulnerability|check-runs|protection/.test(req.path) ? { status: 403, data: { message: "Forbidden" } } : base(req);
  const out = output();
  assert.equal(await run(["plan", REPO], gh, out.write), 0, out.text());
  assert.match(out.text(), /^note security:dependabot-alerts {2}Turn on Dependabot alerts\. The script cannot read this setting/m);
  assert.match(out.text(), /^note security:vulnerability-reporting {2}/m);
  assert.match(out.text(), /The script cannot read the checks\. Name them with --checks\./);
});

test("run reports an API error in one line and exits 1", async () => {
  const gh = async () => ({ status: 403, data: { message: "Must have admin rights" } });
  const out = output();
  assert.equal(await run(["plan", REPO], gh, out.write), 1);
  assert.equal(out.text(), "GET repos/me/app: 403 Must have admin rights\n");
});

test("plan prints Already set. for an ok item", async () => {
  const { gh } = fakeGitHub(doneRepo());
  const out = output();
  assert.equal(await run(["plan", REPO], gh, out.write), 0);
  assert.match(out.text(), /^ok {3}merge:squash-only {2}Already set\.$/m);
});

// #417 and L1 on #418: the script runs through a symlinked skill folder,
// also when Node keeps the symlink path of the main module.
for (const flags of [[], ["--preserve-symlinks-main"]]) {
  test(`the script runs when its skill folder is a symlink ${flags.join(" ")}`.trim(), (t) => {
    const dir = mkdtempSync(join(tmpdir(), "set-up-dkstack-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const link = join(dir, "set-up-dkstack");
    symlinkSync(join(repoRoot, "skills", "set-up-dkstack"), link, "junction");
    const r = spawnSync(process.execPath, [...flags, join(link, "scripts", "github-settings.mjs")], { encoding: "utf8" });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /Usage:/);
  });
}
